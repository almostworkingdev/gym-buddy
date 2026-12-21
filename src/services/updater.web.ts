import type { UpdateManifest } from '@/domain/update';

export async function checkForUpdate(): Promise<{ checked: boolean; update: UpdateManifest | null }> { return { checked: true, update: null }; }
export async function downloadAndInstall(_m: UpdateManifest, _p: (f: number) => void): Promise<void> {}
