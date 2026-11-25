import { cancelRest, restRemainingMs, startRest, type RestDeps } from '@/services/restTimer';

function fakeDeps() {
  const scheduled = new Map<string, number>();
  let n = 0;
  const deps: RestDeps = {
    schedule: jest.fn(async (at: number) => { const id = `n${++n}`; scheduled.set(id, at); return id; }),
    cancel: jest.fn(async (id: string) => { scheduled.delete(id); }),
  };
  return { deps, scheduled };
}

it('schedules exactly one notification at the end of the rest', async () => {
  const { deps, scheduled } = fakeDeps();
  const r = await startRest(90, 1_000, deps);
  expect(r.endsAt).toBe(91_000);
  expect(deps.schedule).toHaveBeenCalledTimes(1);
  expect([...scheduled.values()]).toEqual([91_000]);
});

it('restarting a rest leaves one outstanding notification', async () => {
  const { deps, scheduled } = fakeDeps();
  const a = await startRest(90, 0, deps);
  await cancelRest(a.notificationId, deps);
  await startRest(60, 10_000, deps);
  expect(scheduled.size).toBe(1);
  expect([...scheduled.values()]).toEqual([70_000]);
});

it('cancelRest(null) does nothing', async () => {
  const { deps } = fakeDeps();
  await cancelRest(null, deps);
  expect(deps.cancel).not.toHaveBeenCalled();
});

it('still returns a timer when notifications are unavailable', async () => {
  const deps: RestDeps = { schedule: async () => null, cancel: async () => {} };
  expect(await startRest(30, 0, deps)).toEqual({ endsAt: 30_000, notificationId: null });
});

it('remaining time never goes negative', () => {
  expect(restRemainingMs(91_000, 100_000)).toBe(0);
  expect(restRemainingMs(91_000, 90_000)).toBe(1_000);
});
