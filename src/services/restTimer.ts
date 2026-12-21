import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { RestAlert } from '@/domain/types';

export const DEFAULT_REST_SEC = 90;
export const REST_CHANNEL = 'rest-timer';
const REST_KIND = 'rest-timer';

export interface RestDeps {
  /** Schedules the "rest over" alert at epoch ms `at`; returns an id, or null if unavailable. */
  schedule(at: number): Promise<string | null>;
  cancel(id: string): Promise<void>;
}

export function restRemainingMs(endsAt: number, now: number): number {
  return Math.max(0, endsAt - now);
}

// Android fixes a channel's sound and vibration when it's created, so each alert style has its own channel.
let restAlert: RestAlert = 'both';
export function setRestAlert(m: RestAlert) { restAlert = m; }
const channelId = (m: RestAlert) => (m === 'both' ? REST_CHANNEL : `${REST_CHANNEL}-${m}`);
const ready = new Set<RestAlert>();
async function ensureChannel(m: RestAlert) {
  if (ready.has(m) || Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(channelId(m), {
    name: m === 'both' ? 'Rest timer' : m === 'vibrate' ? 'Rest timer (vibrate only)' : 'Rest timer (sound only)',
    // eslint-disable-next-line import/namespace -- re-exported enum the plugin can't follow; tsc verifies it
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: m === 'sound' ? null : [0, 400, 200, 400],
    enableVibrate: m !== 'sound',
    sound: m === 'vibrate' ? null : 'default',
  });
  ready.add(m);
}

export const expoRestDeps: RestDeps = {
  async schedule(at) {
    if (Platform.OS === 'web') return null;
    try {
      const perm = await Notifications.getPermissionsAsync();
      const granted = perm.granted || (await Notifications.requestPermissionsAsync()).granted;
      if (!granted) return null;
      const m = restAlert;
      await ensureChannel(m);
      return await Notifications.scheduleNotificationAsync({
        content: { title: 'Rest over. Next set.', data: { kind: REST_KIND } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: channelId(m) },
      });
    } catch {
      return null;
    }
  },
  async cancel(id) {
    try { await Notifications.cancelScheduledNotificationAsync(id); } catch { /* already fired */ }
  },
};

/** Ask for notification permission up front (at workout start), not mid-set. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted || (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function startRest(seconds: number, now: number, deps: RestDeps = expoRestDeps) {
  const endsAt = now + seconds * 1000;
  const notificationId = await deps.schedule(endsAt);
  return { endsAt, notificationId };
}

export async function cancelRest(notificationId: string | null, deps: RestDeps = expoRestDeps) {
  if (notificationId) await deps.cancel(notificationId);
}

/** Rest alerts are handled in-app while the app is open; only show them when backgrounded. */
export function installNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      const isRest = (n.request.content.data as { kind?: string } | undefined)?.kind === REST_KIND;
      // In the app, the rest alert shows on screen; it only makes its sound (if that's the chosen style).
      return { shouldShowBanner: !isRest, shouldShowList: !isRest, shouldPlaySound: !isRest || restAlert !== 'vibrate', shouldSetBadge: false };
    },
  });
}
