import { defaultSchedule, nextRoutineDay, suggestGymDays, weekdayIndex } from '@/domain/schedule';
import type { DaySchedule, Routine } from '@/domain/types';

const day = (type: DaySchedule['type']): DaySchedule => ({ type, start: '08:00', end: '17:00', commuteMin: 0 });
const owner = [day('office'), day('home'), day('office'), day('home'), day('home'), day('off'), day('off')];

it('suggests Tue/Thu/Sat for the owner’s week', () => expect(suggestGymDays(owner, 3)).toEqual([1, 3, 5]));
it('spreads days out when all days are equal', () => expect(suggestGymDays(Array(7).fill(day('home')), 3)).toEqual([0, 2, 4]));
it('avoids office days when it can', () => {
  const r = suggestGymDays(owner, 5);
  expect(r).toHaveLength(5);
  expect(r).not.toContain(0);
  expect(r).not.toContain(2);
});
it('returns every day for 7', () => expect(suggestGymDays(owner, 7)).toEqual([0, 1, 2, 3, 4, 5, 6]));
it('counts Monday as 0', () => expect(weekdayIndex(new Date(2026, 10, 23))).toBe(0));
it('defaults to a Mon–Fri week, reminders off', () => {
  const s = defaultSchedule();
  expect(s.days).toHaveLength(7);
  expect(s.days[5].type).toBe('off');
  expect(s.reminder.enabled).toBe(false);
});
it('nextRoutineDay wraps', () => {
  const r: Routine = { days: [{ id: 'a', name: 'A', slots: [], finisherMin: 0 }, { id: 'b', name: 'B', slots: [], finisherMin: 0 }], nextIndex: 5, basis: { build: 'muscle', experience: 'beginner', daysPerWeek: 2 } };
  expect(nextRoutineDay(r).id).toBe('b');
});
