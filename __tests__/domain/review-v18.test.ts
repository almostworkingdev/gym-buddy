import { createGoal, goalProgress } from '@/domain/goals';
import { platesText } from '@/domain/plates';
import { widgetProps } from '@/domain/widget';
import { emptyAppData, type Goal, type Profile } from '@/domain/types';
import { sessionWith } from '../../test-utils/session';

const NOW = new Date(2026, 11, 21, 18);
const man: Profile = { name: 'J', dob: '1999-06-15', sex: 'male', heightCm: 178, weightKg: 84, experience: 'beginner', injuries: [], build: 'general', measuringEnabled: false };

it('#3 a part you can’t measure (measuring off) or haven’t logged (a lift) does not trap the goal at 99%', () => {
  const g = createGoal(man, [], [], +NOW);
  expect(goalProgress(g, { weeks: 12 }, false).pct).toBe(100);
  expect(goalProgress(g, { weeks: 12 }, true).pct).toBe(99); // measuring on: the waist is still needed
  const s: Goal = { ...createGoal({ ...man, build: 'strength' }, [], [], +NOW) };
  expect(goalProgress(s, { bench: 1.1, squat: 1.3 }, true).pct).toBe(100);
});

it('#4/#7 plates: no long decimals; nothing to load', () => {
  expect(platesText(137.79, 'imperial')).toBe('Each side: 45 · bar 45 lb (2.79 lb over: round to 135)');
  expect(platesText(21, 'metric')).toBe('Just the bar (20 kg) · 1 kg over: round to 20');
  expect(platesText(132.27735, 'imperial')).toBe('Each side: 35 + 5 + 2.5 · bar 45 lb (2.28 lb over: round to 130)');
});

it('#1/#2/#10 widget: date shown, Health Connect burn used, "done" after training today', () => {
  const d = { ...emptyAppData, profile: man, sessions: [sessionWith([['bench_press', 60, 8]], +NOW - 3_600_000, 45, 'hard')] };
  const w = widgetProps(d, NOW, 900)!;
  expect(w.dayLabel).toBe('Mon 21 Dec');
  expect(w.today).toBe('Workout done');
  expect(w.kcalLeft).toBe(widgetProps(d, NOW, 0)!.kcalLeft + 900);
});
