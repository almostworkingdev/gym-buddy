package com.gymbuddy.recipereader

import android.graphics.Bitmap
import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.BufferedOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.RandomAccessFile
import java.nio.ByteOrder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Reads recipe text from the user's own screenshots and saved videos, entirely on the phone:
 * on-screen text (ML Kit) and the audio track converted to 16 kHz mono WAV for Whisper.
 */
class RecipeReaderModule : Module() {
  @Volatile private var cancelled = false
  private val recognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }
  private val context get() = appContext.reactContext ?: throw CodedException("NO_CONTEXT", "App context unavailable", null)

  override fun definition() = ModuleDefinition {
    Name("RecipeReader")
    Events("onProgress")

    Function("cancel") { cancelled = true }

    // All three run on Dispatchers.IO, not Expo's single shared AsyncFunction thread: reading a video takes
    // up to a minute, and blocking that thread would stall every other native call (saving data included).
    AsyncFunction("readImageText") Coroutine { uri: String ->
      withContext(Dispatchers.IO) {
        val image = InputImage.fromFilePath(context, Uri.parse(uri))
        lines(Tasks.await(recognizer.process(image)))
      }
    }

    AsyncFunction("readVideoFrames") Coroutine { uri: String, stepMs: Int, maxFrames: Int ->
      withContext(Dispatchers.IO) { readFrames(uri, stepMs, maxFrames) }
    }

    AsyncFunction("extractAudio16k") Coroutine { uri: String, maxSeconds: Int ->
      cancelled = false
      withContext(Dispatchers.IO) { extractAudio(Uri.parse(uri), maxSeconds) }
    }
  }

  private fun readFrames(uri: String, stepMs: Int, maxFrames: Int): List<String> {
      cancelled = false
      val r = MediaMetadataRetriever()
      try {
        r.setDataSource(context, Uri.parse(uri))
        val durationMs = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
        val count = minOf(maxFrames.toLong(), durationMs / stepMs + 1).toInt().coerceAtLeast(1)
        val out = mutableListOf<String>()
        for (i in 0 until count) {
          if (cancelled) break
          val us = i.toLong() * stepMs * 1000
          val frame: Bitmap? = if (Build.VERSION.SDK_INT >= 27) {
            r.getScaledFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, 1080, 1920)
          } else {
            r.getFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
          }
          if (frame != null) {
            out += lines(Tasks.await(recognizer.process(InputImage.fromBitmap(frame, 0))))
            frame.recycle()
          }
          sendEvent("onProgress", mapOf("step" to "frames", "done" to i + 1, "total" to count))
        }
        return out
      } finally {
        r.release()
      }
  }

  private fun lines(text: com.google.mlkit.vision.text.Text): List<String> =
    text.textBlocks.flatMap { b -> b.lines.map { it.text } }

  /** Decodes the first audio track, mixes to mono, resamples to 16 kHz, writes a 16-bit PCM WAV. Returns its file:// URI or null if there's no audio. */
  private fun extractAudio(uri: Uri, maxSeconds: Int): String? {
    val ex = MediaExtractor()
    ex.setDataSource(context, uri, null)
    val track = (0 until ex.trackCount).firstOrNull { ex.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true }
      ?: run { ex.release(); return null }
    ex.selectTrack(track)
    val inFormat = ex.getTrackFormat(track)
    val codec = MediaCodec.createDecoderByType(inFormat.getString(MediaFormat.KEY_MIME)!!)
    codec.configure(inFormat, null, null, 0)
    codec.start()

    // Only one recording at a time: drop leftovers from earlier reads.
    context.cacheDir.listFiles { f -> f.name.startsWith("recipe-audio-") }?.forEach { it.delete() }
    val file = File(context.cacheDir, "recipe-audio-${System.currentTimeMillis()}.wav")
    val out = BufferedOutputStream(FileOutputStream(file))
    out.write(ByteArray(44)) // header filled in at the end
    var rate = inFormat.getInteger(MediaFormat.KEY_SAMPLE_RATE)
    var channels = inFormat.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
    var isFloat = false
    val maxOut = maxSeconds.toLong() * 16000
    var written = 0L
    // Streaming linear resampler state.
    var t = 0.0
    var inIndex = 0L
    var prev = 0f
    val info = MediaCodec.BufferInfo()
    var inputDone = false
    var outputDone = false
    var idleAfterInput = 0 // some decoders never flag end-of-stream; stop after ~2 s of silence from it

    fun emit(x: Float) {
      if (inIndex == 0L) prev = x
      val step = rate / 16000.0
      while (t <= inIndex && written < maxOut) {
        val frac = (t - (inIndex - 1)).toFloat().coerceIn(0f, 1f)
        val v = (prev + (x - prev) * frac).coerceIn(-1f, 1f)
        val s = (v * 32767).toInt()
        out.write(s and 0xff); out.write((s shr 8) and 0xff)
        written++
        t += step
      }
      prev = x
      inIndex++
    }

    try {
      while (!outputDone && !cancelled && written < maxOut) {
        if (!inputDone) {
          val i = codec.dequeueInputBuffer(10_000)
          if (i >= 0) {
            val buf = codec.getInputBuffer(i)!!
            val n = ex.readSampleData(buf, 0)
            if (n < 0) {
              codec.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
              inputDone = true
            } else {
              codec.queueInputBuffer(i, 0, n, ex.sampleTime, 0)
              ex.advance()
            }
          }
        }
        val o = codec.dequeueOutputBuffer(info, 10_000)
        if (o == MediaCodec.INFO_TRY_AGAIN_LATER && inputDone && ++idleAfterInput > 200) break
        when {
          o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED -> {
            val f = codec.outputFormat
            rate = f.getInteger(MediaFormat.KEY_SAMPLE_RATE)
            channels = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
            isFloat = f.containsKey(MediaFormat.KEY_PCM_ENCODING) && f.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_FLOAT
          }
          o >= 0 -> {
            val buf = codec.getOutputBuffer(o)!!.order(ByteOrder.LITTLE_ENDIAN)
            buf.position(info.offset); buf.limit(info.offset + info.size)
            if (isFloat) {
              val fb = buf.asFloatBuffer()
              while (fb.remaining() >= channels) { var sum = 0f; repeat(channels) { sum += fb.get() }; emit(sum / channels) }
            } else {
              val sb = buf.asShortBuffer()
              while (sb.remaining() >= channels) { var sum = 0f; repeat(channels) { sum += sb.get() / 32768f }; emit(sum / channels) }
            }
            codec.releaseOutputBuffer(o, false)
            if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) outputDone = true
          }
        }
      }
    } finally {
      out.close()
      codec.stop(); codec.release(); ex.release()
    }
    writeWavHeader(file, written)
    return "file://${file.absolutePath}"
  }

  private fun writeWavHeader(file: File, samples: Long) {
    val data = samples * 2
    RandomAccessFile(file, "rw").use { f ->
      fun i32(v: Long) { f.write((v and 0xff).toInt()); f.write(((v shr 8) and 0xff).toInt()); f.write(((v shr 16) and 0xff).toInt()); f.write(((v shr 24) and 0xff).toInt()) }
      fun i16(v: Int) { f.write(v and 0xff); f.write((v shr 8) and 0xff) }
      f.seek(0)
      f.writeBytes("RIFF"); i32(36 + data); f.writeBytes("WAVE")
      f.writeBytes("fmt "); i32(16); i16(1); i16(1); i32(16000); i32(32000); i16(2); i16(16)
      f.writeBytes("data"); i32(data)
    }
  }
}
