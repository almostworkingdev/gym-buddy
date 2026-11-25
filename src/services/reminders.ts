import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Schedule } from '@/domain/types';

const KIND = 'gym-reminder';
type Weekly = { weekday: number; hour: number; minute: number; body: string };

export interface ReminderDeps {
  supported: boolean;
  cancelAll(): Promise<void>;
  scheduleWeekly(r: Weekly): Promise<void>;
}

export const expoReminderDeps: ReminderDeps = {
  supported: Platform.OS === 'android',
  async cancelAll() {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(all.filter((n) => (n.content.data as { kind?: string } | undefined)?.kind === KIND)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  },
  async scheduleWeekly({ weekday, hour, minute, body }) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Gym Buddy', body, data: { kind: KIND } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour, minute },
    });
  },
};

/** Replaces all gym-day reminders to match the schedule. Returns how many are scheduled. */
export async function syncGymReminders(schedule: Schedule, deps: ReminderDeps = expoReminderDeps): Promise<number> {
  if (!deps.supported) return 0;
  await deps.cancelAll();
  if (!schedule.reminder.enabled) return 0;
  const [hour, minute] = schedule.reminder.time.split(':').map(Number);
  let n = 0;
  for (const day of schedule.gymDays) {
    const end = schedule.days[day]?.end ?? '17:00';
    const body = schedule.trainPref === 'after' ? `Gym today — after ${end}?` : 'Gym day today 💪';
    // Expo weekdays: 1 = Sunday … 7 = Saturday; ours: 0 = Monday … 6 = Sunday.
    await deps.scheduleWeekly({ weekday: ((day + 1) % 7) + 1, hour, minute, body });
    n += 1;
  }
  return n;
}
