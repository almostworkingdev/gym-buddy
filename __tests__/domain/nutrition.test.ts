import { calorieTarget, foodTargets, proteinTarget } from '@/domain/nutrition';
import type { Profile } from '@/domain/types';

const p: Profile = { name: 'J', dob: '1999-06-15', sex: 'male', heightCm: 178, weightKg: 84, experience: 'beginner', injuries: [], build: 'muscle', measuringEnabled: false };
const NOW = new Date('2026-11-30');

it('protein per kg by build, rounded to 5 g', () => {
  expect(proteinTarget(p)).toBe(150);                     // 84 × 1.8 = 151.2
  expect(proteinTarget({ ...p, build: 'cut' })).toBe(185); // 84 × 2.2 = 184.8
  expect(proteinTarget({ ...p, build: 'general' })).toBe(135);
});
it('calories: Mifflin–St Jeor × activity, adjusted for build', () => {
  // BMR = 10×84 + 6.25×178 − 5×27 + 5 = 1822.5; ×1.55 (3 days) = 2824.9; muscle +10% = 3107 → 3105
  expect(calorieTarget(p, 3, NOW)).toBe(3105);
  expect(calorieTarget({ ...p, build: 'cut' }, 3, NOW)).toBe(2260);     // ×0.8
  expect(calorieTarget({ ...p, sex: 'female', build: 'general' }, 2, NOW)).toBe(2280); // (1822.5−166)×1.375
});
it('never NaN with a bad date of birth', () => {
  expect(Number.isFinite(calorieTarget({ ...p, dob: 'x' }, 3, NOW))).toBe(true);
});
it('foodTargets: overrides win, otherwise computed from profile and gym days', () => {
  expect(foodTargets(p, 3, undefined, NOW)).toEqual({ protein: 150, kcal: 3105 });
  expect(foodTargets(p, 3, { protein: 180 }, NOW)).toEqual({ protein: 180, kcal: 3105 });
});

it('a zero override (bad backup) falls back to automatic', () => {
  expect(foodTargets(p, 3, { protein: 0, kcal: 0 }, NOW)).toEqual({ protein: 150, kcal: 3105 });
});
