import { baseCalories, foodTargets, proteinTarget } from '@/domain/nutrition';
import type { Profile } from '@/domain/types';

const p: Profile = { name: 'J', dob: '1999-06-15', sex: 'male', heightCm: 178, weightKg: 84, experience: 'beginner', injuries: [], build: 'muscle', measuringEnabled: false };
const NOW = new Date('2026-11-30');

it('protein per kg by build, rounded to 5 g', () => {
  expect(proteinTarget(p)).toBe(150);                     // 84 × 1.8 = 151.2
  expect(proteinTarget({ ...p, build: 'cut' })).toBe(185); // 84 × 2.2 = 184.8
  expect(proteinTarget({ ...p, build: 'general' })).toBe(135);
});
it('base calories: Mifflin–St Jeor × 1.2, adjusted for build', () => {
  // BMR = 10×84 + 6.25×178 − 5×27 + 5 = 1822.5
  expect(baseCalories({ ...p, build: 'cut' }, NOW)).toBe(1750);                    // ×1.2×0.8
  expect(baseCalories({ ...p, sex: 'female', build: 'general' }, NOW)).toBe(1990); // (1822.5−166)×1.2
});
it('never NaN with a bad date of birth', () => {
  expect(Number.isFinite(baseCalories({ ...p, dob: 'x' }, NOW))).toBe(true);
});
it('foodTargets: overrides win, otherwise computed', () => {
  expect(foodTargets(p, 0, undefined, NOW)).toEqual({ protein: 150, kcal: 2405 });
  expect(foodTargets(p, 0, { protein: 180 }, NOW)).toEqual({ protein: 180, kcal: 2405 });
  expect(foodTargets(p, 0, { protein: 0, kcal: 0 }, NOW)).toEqual({ protein: 150, kcal: 2405 });
});
