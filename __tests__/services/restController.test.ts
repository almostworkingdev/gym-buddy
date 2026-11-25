import { createRestController } from '@/services/restController';
import type { RestDeps } from '@/services/restTimer';

function fakeDeps() {
  const scheduled = new Map<string, number>();
  let n = 0;
  const deps: RestDeps = {
    schedule: async (at) => {
      await new Promise((r) => setTimeout(r, 5)); // permission check + scheduling are async
      const id = `n${++n}`;
      scheduled.set(id, at);
      return id;
    },
    cancel: async (id) => { scheduled.delete(id); },
  };
  return { deps, scheduled };
}

it('rapid overlapping starts leave exactly one alert scheduled', async () => {
  const { deps, scheduled } = fakeDeps();
  const c = createRestController(deps, () => 0);
  await Promise.all([c.start(90), c.start(90), c.start(90)]);
  expect(scheduled.size).toBe(1);
  expect(c.getState()?.notificationId).toBe([...scheduled.keys()][0]);
});

it('stop cancels the outstanding alert even when called right after start', async () => {
  const { deps, scheduled } = fakeDeps();
  const c = createRestController(deps, () => 0);
  void c.start(90);
  await c.stop();
  expect(scheduled.size).toBe(0);
  expect(c.getState()).toBeNull();
});

it('state survives across subscribers (screen left and re-entered)', async () => {
  const { deps } = fakeDeps();
  const c = createRestController(deps, () => 1_000);
  await c.start(60);
  const seen: unknown[] = [];
  const unsub = c.subscribe(() => seen.push(c.getState()));
  expect(c.getState()).toMatchObject({ endsAt: 61_000, totalMs: 60_000 });
  await c.stop();
  unsub();
  expect(seen).toEqual([null]);
});

it('finishing naturally clears state without cancelling', async () => {
  const { deps, scheduled } = fakeDeps();
  const c = createRestController(deps, () => 0);
  await c.start(30);
  await c.stop({ cancel: false });
  expect(scheduled.size).toBe(1);
  expect(c.getState()).toBeNull();
});
