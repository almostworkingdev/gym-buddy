import { createAppStore } from './store';

/** Web build: persist in localStorage (expo-sqlite needs extra wasm setup on web). */
export const useAppStore = createAppStore({
  getItem: (k) => globalThis.localStorage?.getItem(k) ?? null,
  setItem: (k, v) => globalThis.localStorage?.setItem(k, v),
  removeItem: (k) => globalThis.localStorage?.removeItem(k),
});
