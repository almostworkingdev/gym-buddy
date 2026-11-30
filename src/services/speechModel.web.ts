import type { SpeechSupport } from '@/domain/speech';

export const MODEL = { url: '', md5: '', mb: 31 };
export const phoneSupport = (): SpeechSupport => 'unsupported';
export const modelInstalled = () => false;
export async function downloadModel(): Promise<void> { throw new Error('unsupported'); }
export async function removeModel(): Promise<void> {}
export async function measureSpeed(): Promise<number> { throw new Error('unsupported'); }
