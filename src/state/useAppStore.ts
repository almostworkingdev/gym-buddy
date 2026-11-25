import Storage from 'expo-sqlite/kv-store';
import { syncGymReminders } from '@/services/reminders';
import { createAppStore } from './store';

/** The app-wide store, persisted on-device with expo-sqlite's key-value store. */
export const useAppStore = createAppStore(
  {
    getItem: (k) => Storage.getItem(k),
    setItem: (k, v) => Storage.setItem(k, v),
    removeItem: (k) => Storage.removeItem(k),
  },
  { onScheduleChange: (s) => void syncGymReminders(s).catch(() => {}) },
);
