import { whisperContext } from './speechModel';
import { RecipeReader } from '../../modules/recipe-reader';
import type { SharedFile } from '@/features/food/shareRoute';

export type ReadProgress = { step: 'image' | 'frames' | 'speech'; done: number; total: number };

let stopSpeech: (() => Promise<void>) | null = null;

export const canReadMedia = () => RecipeReader !== null;

export function cancelRead() {
  RecipeReader?.cancel();
  void stopSpeech?.();
}

/** Reads on-screen text and speech from the user's own screenshots/videos, all on the phone. */
export async function readMedia(files: SharedFile[], listen: boolean, onProgress: (p: ReadProgress) => void): Promise<{ screenLines: string[]; spoken: string }> {
  if (!RecipeReader) throw new Error('unsupported');
  const reader = RecipeReader;
  const screenLines: string[] = [];
  let spoken = '';
  const images = files.filter((f) => f.kind === 'image');
  for (const [i, f] of images.entries()) {
    onProgress({ step: 'image', done: i, total: images.length });
    screenLines.push(...await reader.readImageText(f.uri));
  }
  for (const f of files.filter((x) => x.kind === 'video')) {
    const sub = reader.addListener('onProgress', (p) => onProgress({ step: 'frames', done: p.done, total: p.total }));
    try { screenLines.push(...await reader.readVideoFrames(f.uri, 1500, 120)); } finally { sub.remove(); }
    if (!listen) continue;
    const wav = await reader.extractAudio16k(f.uri, 300);
    if (!wav) continue;
    onProgress({ step: 'speech', done: 0, total: 100 });
    const ctx = await whisperContext();
    const job = ctx.transcribe(wav, { language: 'en', onProgress: (p: number) => onProgress({ step: 'speech', done: p, total: 100 }) });
    stopSpeech = job.stop;
    try { spoken += ` ${(await job.promise).result}`; } finally { stopSpeech = null; }
  }
  return { screenLines, spoken: spoken.trim() };
}
