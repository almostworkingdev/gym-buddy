import type { StateStorage } from 'zustand/middleware';

/**
 * Saves at most once per `delayMs`, always the latest value. The whole app state is one JSON value
 * (about 1 MB after a year of use), and a workout changes it on every tap; this turns a burst of taps
 * into one write. Call `flush()` when the app leaves the screen so nothing waits in memory.
 */
export function batchedStorage(base: StateStorage, delayMs: number): StateStorage & { flush(): void } {
  const pending = new Map<string, string>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    for (const [k, v] of pending) void Promise.resolve(base.setItem(k, v)).catch(() => {});
    pending.clear();
  };
  return {
    getItem: (k) => (pending.has(k) ? pending.get(k)! : base.getItem(k)),
    setItem: (k, v) => {
      pending.set(k, v);
      timer ??= setTimeout(flush, delayMs);
    },
    removeItem: (k) => { pending.delete(k); return base.removeItem(k); },
    flush,
  };
}
