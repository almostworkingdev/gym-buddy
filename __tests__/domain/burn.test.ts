import { dayBurn, workoutBurn } from '@/domain/burn';
import { baseCalories, foodTargets } from '@/domain/nutrition';
import type { Profile } from '@/domain/types';
import { sessionWith } from '../../test-utils/session';

const AT = new Date(2026, 10, 30, 18).getTime();
const p: Profile = { name: 'J', dob: '1999-06-15', sex: 'male', heightCm: 178, weightKg: 84, experience: 'beginner', injuries: [], build: 'muscle', measuringEnabled: false };
const NOW = new Date('2026-11-30');

it('workout burn = MET × kg × hours', () => {
  expect(workoutBurn(sessionWith([['bench_press', 60, 8]], AT, 45, 'hard'), 80, [])).toBe(360);
  expect(workoutBurn(sessionWith([['bench_press', 60, 8]], AT, 60, 'medium'), 80, [])).toBe(400);
  expect(workoutBurn(sessionWith([['bench_press', 60, 8]], AT, 60), 80, [])).toBe(400); // freestyle
});
it('day burn: Health Connect wins when it has data, otherwise workouts that day', () => {
  const s = [sessionWith([['bench_press', 60, 8]], AT, 45, 'hard'), sessionWith([['bench_press', 60, 8]], AT - 86_400_000, 45, 'hard')];
  const day = new Date(AT);
  expect(dayBurn(s, day, 80, [], null)).toEqual({ kcal: 360, source: 'workouts' });
  expect(dayBurn(s, day, 80, [], { activeKcal: 520 })).toEqual({ kcal: 520, source: 'health' });
  expect(dayBurn(s, day, 80, [], { activeKcal: 0 })).toEqual({ kcal: 360, source: 'workouts' });
});
it('calorie target = base (BMR × 1.2, goal-adjusted) + burned; overrides win', () => {
  expect(baseCalories(p, NOW)).toBe(2405);
  expect(foodTargets(p, 450, undefined, NOW).kcal).toBe(2855);
  expect(foodTargets(p, 450, { kcal: 3000 }, NOW).kcal).toBe(3000);
  expect(foodTargets(p, 450, { kcal: 0 }, NOW).kcal).toBe(2855);
});
