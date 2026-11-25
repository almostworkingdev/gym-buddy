import { currentPosition, type LocationDeps } from '@/services/location';

const ok: LocationDeps = { requestPermission: async () => true, getPosition: async () => ({ lat: 1, lng: 2 }) };

it('returns the position', async () => expect(await currentPosition(ok)).toEqual({ lat: 1, lng: 2 }));
it('returns null when permission is denied', async () =>
  expect(await currentPosition({ ...ok, requestPermission: async () => false })).toBeNull());
it('returns null when reading fails', async () =>
  expect(await currentPosition({ ...ok, getPosition: async () => { throw new Error('off'); } })).toBeNull());
it('gives up after the timeout', async () => {
  jest.useFakeTimers();
  const p = currentPosition({ ...ok, getPosition: () => new Promise(() => {}) }, 8000);
  await jest.advanceTimersByTimeAsync(8001);
  await expect(p).resolves.toBeNull();
  jest.useRealTimers();
});
