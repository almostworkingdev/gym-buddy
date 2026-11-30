import * as Device from 'expo-device';
import { Directory, File, Paths } from 'expo-file-system';

import { estimateSeconds, speechSupport, type SpeechSupport } from '@/domain/speech';
// whisper.rn's package exports hide its types from TypeScript; the runtime import works as documented.
import type * as Whisper from '../../node_modules/whisper.rn/lib/typescript/index';

/** Optional speech model (Whisper tiny.en, MIT): downloaded only if the user opts in. Runs on the phone. */
export const MODEL = {
  url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.en-q5_1.bin',
  md5: '42e56b612f0797e41c887536792c98b5',
  mb: 31,
};

const dir = () => new Directory(Paths.document, 'whisper');
const file = () => new File(dir(), 'ggml-tiny.en-q5_1.bin');
let ctx: Promise<Whisper.WhisperContext> | null = null;

export const phoneSupport = (): SpeechSupport =>
  speechSupport({ totalMemory: Device.totalMemory, archs: Device.supportedCpuArchitectures, yearClass: Device.deviceYearClass });

export function modelInstalled(): boolean {
  try { return file().exists; } catch { return false; }
}

export async function downloadModel(onProgress: (fraction: number) => void): Promise<void> {
  const d = dir();
  if (!d.exists) d.create({ intermediates: true });
  const f = file();
  if (f.exists) f.delete();
  const part = new File(d, 'model.part');
  if (part.exists) part.delete();
  await File.downloadFileAsync(MODEL.url, part, { onProgress: (p) => p.totalBytes && onProgress(p.bytesWritten / p.totalBytes) });
  if (part.info({ md5: true }).md5 !== MODEL.md5) { part.delete(); throw new Error('bad-download'); }
  part.move(f);
}

export async function removeModel(): Promise<void> {
  const c = ctx; ctx = null;
  await (await c?.catch(() => null))?.release();
  if (modelInstalled()) file().delete();
}

export function whisperContext(): Promise<Whisper.WhisperContext> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- see the type import note above
  const { initWhisper } = require('whisper.rn') as typeof Whisper;
  ctx ??= initWhisper({ filePath: file().uri });
  return ctx;
}

/** Seconds this phone needs for a 60 s video (runs whisper.cpp's built-in benchmark, ~2–10 s). */
export async function measureSpeed(): Promise<number> {
  const b = await (await whisperContext()).bench(4);
  return estimateSeconds(b, 60);
}
