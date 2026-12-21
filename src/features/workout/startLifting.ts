import { router } from 'expo-router';
import { ensureNotificationPermission } from '@/services/restTimer';
import { useAppStore } from '@/state/useAppStore';

/** Starts the workout clock (once) and opens the workout. Used after the warm-up or when skipping it. */
export function startLifting() {
  void ensureNotificationPermission();
  useAppStore.getState().dispatchSession({ type: 'startFirstSet', now: Date.now() });
  router.replace('/workout/active');
}
