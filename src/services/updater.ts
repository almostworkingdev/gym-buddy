import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';

import { UPDATE_MANIFEST_URL } from '@/config';
import { isNewer, parseManifest, type UpdateManifest } from '@/domain/update';

const apkFile = () => new File(Paths.cache, 'gym-buddy-update.apk');

/**
 * Asks GitHub for the newest build. `checked` is false when the check itself failed (offline, GitHub down),
 * so the caller can try again soon instead of waiting a day.
 */
export async function checkForUpdate(): Promise<{ checked: boolean; update: UpdateManifest | null }> {
  if (Platform.OS !== 'android' || !UPDATE_MANIFEST_URL) return { checked: true, update: null };
  try {
    const res = await fetch(UPDATE_MANIFEST_URL);
    if (!res.ok) return { checked: false, update: null };
    const m = parseManifest(await res.json());
    const current = Constants.expoConfig?.android?.versionCode ?? 0;
    const update = m && isNewer(m, current, Device.supportedCpuArchitectures ?? []) ? m : null;
    // Already up to date: drop a downloaded update left over from an earlier install.
    if (!update) { const f = apkFile(); if (f.exists) f.delete(); }
    return { checked: true, update };
  } catch { return { checked: false, update: null }; }
}

/**
 * Downloads the APK (or reuses one already downloaded and checked), then opens Android's installer.
 * Reuse matters the first time: Android may send the user to "allow installs from this app" and drop the installer.
 */
export async function downloadAndInstall(m: UpdateManifest, onProgress: (fraction: number) => void): Promise<void> {
  const file = apkFile();
  if (!(file.exists && (await file.digest('SHA-256')) === m.apk.sha256)) {
    if (file.exists) file.delete();
    await File.downloadFileAsync(m.apk.url, file, { onProgress: (p) => p.totalBytes && onProgress(p.bytesWritten / p.totalBytes) });
    if ((await file.digest('SHA-256')) !== m.apk.sha256) { file.delete(); throw new Error('bad-download'); }
  }
  onProgress(1);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: file.contentUri, flags: 1 /* FLAG_GRANT_READ_URI_PERMISSION */, type: 'application/vnd.android.package-archive',
  });
}
