import { syncGymReminders, type ReminderDeps } from '@/services/reminders';
import { defaultSchedule } from '@/domain/schedule';

function fake() {
  const scheduled: { weekday: number; hour: number; minute: number; body: string }[] = [];
  const deps: ReminderDeps = {
    cancelAll: jest.fn(async () => { scheduled.length = 0; }),
    scheduleWeekly: jest.fn(async (r) => { scheduled.push(r); }),
    supported: true,
  };
  return { deps, scheduled };
}

it('schedules one weekly reminder per gym day, in expo weekday numbering', async () => {
  const { deps, scheduled } = fake();
  const s = { ...defaultSchedule(), gymDays: [1, 3, 5], reminder: { enabled: true, time: '17:30' } };
  expect(await syncGymReminders(s, deps)).toBe(3);
  expect(scheduled.map((r) => r.weekday)).toEqual([3, 5, 7]);
  expect(scheduled[0]).toMatchObject({ hour: 17, minute: 30, body: 'Gym today — after 17:00?' });
});
it('clears old reminders and schedules none when disabled', async () => {
  const { deps, scheduled } = fake();
  scheduled.push({ weekday: 1, hour: 1, minute: 1, body: 'old' });
  expect(await syncGymReminders({ ...defaultSchedule(), gymDays: [1] }, deps)).toBe(0);
  expect(scheduled).toHaveLength(0);
});
it('uses a general message when not training after work', async () => {
  const { deps, scheduled } = fake();
  await syncGymReminders({ ...defaultSchedule(), trainPref: 'before', gymDays: [6], reminder: { enabled: true, time: '06:15' } }, deps);
  expect(scheduled[0]).toEqual({ weekday: 1, hour: 6, minute: 15, body: 'Gym day today 💪' });
});
