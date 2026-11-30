import { requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

type Progress = { step: 'frames'; done: number; total: number };
type Native = {
  readImageText(uri: string): Promise<string[]>;
  readVideoFrames(uri: string, stepMs: number, maxFrames: number): Promise<string[]>;
  extractAudio16k(uri: string, maxSeconds: number): Promise<string | null>;
  cancel(): void;
  addListener(event: 'onProgress', cb: (p: Progress) => void): EventSubscription;
};

/** Null on web/iPhone (Android-only native module). */
export const RecipeReader = requireOptionalNativeModule<Native>('RecipeReader');
