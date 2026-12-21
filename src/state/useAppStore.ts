import Storage from 'expo-sqlite/kv-store';
import { AppState } from 'react-native';
import { syncGymReminders } from '@/services/reminders';
import { batchedStorage } from './batchedStorage';
import { createAppStore } from './store';

// Saves are batched (one write per 400 ms burst) and flushed as soon as the app leaves the screen.
const storage = batchedStorage(
  {
    getItem: (k) => Storage.getItem(k),
    setItem: (k, v) => Storage.setItem(k, v),
    removeItem: (k) => Storage.removeItem(k),
  },
  400,
);
AppState.addEventListener('change', (s) => { if (s !== 'active') storage.flush(); });

/** The app-wide store, persisted on-device with expo-sqlite's key-value store. */
export const useAppStore = createAppStore(storage, { onScheduleChange: (s) => void syncGymReminders(s).catch(() => {}) });
