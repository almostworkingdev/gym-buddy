import { useSyncExternalStore } from 'react';
import { cancelRest, expoRestDeps, startRest, type RestDeps } from './restTimer';

export type RestState = { endsAt: number; totalMs: number; notificationId: string | null } | null;

/**
 * One rest timer for the whole app. Calls are queued so overlapping start/stop
 * (fast taps, leaving the screen) can never leave an orphaned alert scheduled.
 */
export function createRestController(deps: RestDeps = expoRestDeps, now: () => number = () => Date.now()) {
  let state: RestState = null;
  let queue: Promise<void> = Promise.resolve();
  const listeners = new Set<() => void>();
  const set = (s: RestState) => { state = s; listeners.forEach((l) => l()); };
  const enqueue = (job: () => Promise<void>) => (queue = queue.then(job, job));

  return {
    getState: () => state,
    subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
    start(seconds: number) {
      return enqueue(async () => {
        if (state) await cancelRest(state.notificationId, deps);
        const r = await startRest(seconds, now(), deps);
        set({ ...r, totalMs: seconds * 1000 });
      });
    },
    stop({ cancel = true }: { cancel?: boolean } = {}) {
      return enqueue(async () => {
        if (state && cancel) await cancelRest(state.notificationId, deps);
        if (state) set(null);
      });
    },
  };
}

export const restController = createRestController();
export function useRest(): RestState {
  return useSyncExternalStore(restController.subscribe, restController.getState, restController.getState);
}
