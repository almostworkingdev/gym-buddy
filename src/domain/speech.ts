/** Can this phone run the Whisper speech model at a usable speed? (Optional download.) */
export type SpeechSupport = 'ok' | 'slow' | 'unsupported';

const GB = 1024 ** 3;

export function speechSupport(d: { totalMemory: number | null; archs: string[] | null; yearClass: number | null }): SpeechSupport {
  if (d.archs && !d.archs.some((a) => a.includes('64'))) return 'unsupported';   // 32-bit phones are far too slow for Whisper
  if (d.totalMemory !== null && d.totalMemory < 2 * GB) return 'unsupported';
  if (d.totalMemory === null || d.totalMemory < 4 * GB) return 'slow';
  if (d.yearClass !== null && d.yearClass < 2018) return 'slow';
  return 'ok';
}

/** Rough seconds to transcribe a video, from whisper.rn's bench (encode + 256-token decode per 30 s window). */
export function estimateSeconds(bench: { encodeMs: number; decodeMs: number }, videoSeconds: number): number {
  const perChunkMs = bench.encodeMs + bench.decodeMs * 0.4;
  return Math.round((Math.ceil(videoSeconds / 30) * perChunkMs) / 1000);
}
