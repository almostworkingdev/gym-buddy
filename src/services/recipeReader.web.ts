import type { SharedFile } from '@/features/food/shareRoute';

export type ReadProgress = { step: 'image' | 'frames' | 'speech'; done: number; total: number };
export const canReadMedia = () => false;
export function cancelRead() {}
export async function readMedia(_files: SharedFile[], _listen: boolean, _onProgress: (p: ReadProgress) => void): Promise<{ screenLines: string[]; spoken: string }> {
  throw new Error('unsupported');
}
