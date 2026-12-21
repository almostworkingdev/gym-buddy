import { widgetProps } from '@/domain/widget';
import { emptyAppData, type AppData, type Profile } from '@/domain/types';
import { sessionWith } from '../../test-utils/session';

const p: Profile = { name: 'Sam', dob: '1999-06-15', sex: 'male', heightCm: 178, weightKg: 84, experience: 'beginner', injuries: [], build: 'muscle', measuringEnabled: false };
const NOW = new Date(2026, 11, 21, 18); // Monday evening
const week = (gymDays: number[]) => ({ days: Array(7).fill({ type: 'office', start: '08:00', end: '17:00', commuteMin: 0 }), gymDays, gymDaysCustom: false }) as unknown as AppData['schedule'];
const data = (patch: Partial<AppData> = {}): AppData => ({ ...emptyAppData, profile: p, ...patch });

it('protein and calories left today, week count, and the day it was made for', () => {
  const d = data({
    food: { entries: [{ id: 'e', at: +NOW - 3_600_000, name: 'x', protein: 50, kcal: 900 }], foods: [], recipes: [] },
    sessions: [sessionWith([['bench_press', 60, 8]], +NOW - 7_200_000, 45, 'hard')],
    schedule: week([0, 2, 4]),
  });
  const w = widgetProps(d, NOW)!;
  expect(w).toMatchObject({ day: '2026-12-21', proteinLeft: 100, proteinGoal: 150, weekDone: 1, weekGoal: 3 });
  expect(w.kcalLeft).toBe(1885); // target 2785 (base 2405.7 + 378 burned, rounded to 5) − 900 eaten
});

it('rest day, nothing eaten, no profile', () => {
  const d = data({ schedule: week([2, 4]) });
  expect(widgetProps(d, NOW)!.today).toBe('Rest day');
  expect(widgetProps({ ...emptyAppData }, NOW)).toBeNull();
});

it('never negative', () => {
  const d = data({ food: { entries: [{ id: 'e', at: +NOW, name: 'x', protein: 400, kcal: 9000 }], foods: [], recipes: [] } });
  expect(widgetProps(d, NOW)).toMatchObject({ proteinLeft: 0, kcalLeft: 0 });
});
