import { isNewer, parseManifest } from '@/domain/update';

const ok = { version: '1.8.0', versionCode: 15, notes: 'Warm-up fixes', apk: { url: 'https://raw.githubusercontent.com/almostworkingdev/gym-buddy/apk/gym-buddy.apk', sha256: 'a'.repeat(64), bytes: 61_000_000, abi: 'arm64-v8a' } };

it('parses a valid manifest', () => {
  expect(parseManifest(ok)).toEqual(ok);
});
it('rejects bad manifests (wrong host, missing fields, junk)', () => {
  expect(parseManifest({ ...ok, apk: { ...ok.apk, url: 'https://evil.example/app.apk' } })).toBeNull();
  expect(parseManifest({ ...ok, apk: { ...ok.apk, url: 'http://raw.githubusercontent.com/x.apk' } })).toBeNull();
  expect(parseManifest({ ...ok, versionCode: '15' })).toBeNull();
  expect(parseManifest({ ...ok, apk: { ...ok.apk, sha256: 'xyz' } })).toBeNull();
  expect(parseManifest(null)).toBeNull();
  expect(parseManifest('nope')).toBeNull();
});
it('only newer version codes count, and only for a matching chip', () => {
  const m = parseManifest(ok)!;
  expect(isNewer(m, 14, ['arm64-v8a', 'armeabi-v7a'])).toBe(true);
  expect(isNewer(m, 15, ['arm64-v8a'])).toBe(false);
  expect(isNewer(m, 16, ['arm64-v8a'])).toBe(false);
  expect(isNewer(m, 14, ['armeabi-v7a'])).toBe(false); // 32-bit phone can't run the 64-bit update
});
