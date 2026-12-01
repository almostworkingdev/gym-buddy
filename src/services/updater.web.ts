import type { UpdateManifest } from '@/domain/update';

export async function checkForUpdate(): Promise<UpdateManifest | null> { return null; }
export async function downloadAndInstall(_m: UpdateManifest, _p: (f: number) => void): Promise<void> {}
