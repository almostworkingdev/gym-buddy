/** Self-update for the sideloaded Android app: a small manifest on GitHub says what the newest build is. */
export interface UpdateManifest {
  version: string;
  versionCode: number;
  notes: string;
  apk: { url: string; sha256: string; bytes: number; abi: string };
}

const ALLOWED_HOSTS = ['raw.githubusercontent.com', 'github.com', 'objects.githubusercontent.com'];

export function parseManifest(x: unknown): UpdateManifest | null {
  const m = x as UpdateManifest;
  if (!m || typeof m !== 'object' || !m.apk || typeof m.apk !== 'object') return null;
  if (typeof m.version !== 'string' || !Number.isInteger(m.versionCode) || typeof m.notes !== 'string') return null;
  const { url, sha256, bytes, abi } = m.apk;
  if (typeof url !== 'string' || typeof abi !== 'string' || !Number.isFinite(bytes) || typeof sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(sha256)) return null;
  try {
    const u = new URL(url);
    // Only download from GitHub, over HTTPS.
    if (u.protocol !== 'https:' || !ALLOWED_HOSTS.includes(u.hostname)) return null;
  } catch { return null; }
  return { version: m.version, versionCode: m.versionCode, notes: m.notes, apk: { url, sha256, bytes, abi } };
}

export function isNewer(m: UpdateManifest, currentCode: number, abis: string[]): boolean {
  return m.versionCode > currentCode && abis.includes(m.apk.abi);
}
