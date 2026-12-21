import { ageOn } from './body';
import type { BuildId, Profile } from './types';

const PROTEIN_PER_KG: Record<BuildId, number> = { cut: 2.2, lean: 2.0, muscle: 1.8, strength: 1.8, general: 1.6 };
const KCAL_ADJUST: Record<BuildId, number> = { cut: 0.8, lean: 1, muscle: 1.1, strength: 1, general: 1 };

const to5 = (n: number) => Math.round(n / 5) * 5;

export function proteinTarget(p: Profile): number {
  return to5(p.weightKg * PROTEIN_PER_KG[p.build]);
}

/** Mifflin–St Jeor BMR × 1.2 (a sitting-still day), adjusted for the goal. Calories burned are added per day. */
export function baseCalories(p: Profile, today: Date): number {
  const age = ageOn(p.dob, today);
  const years = Number.isFinite(age) ? age : 30;
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * years + (p.sex === 'female' ? -161 : 5);
  return to5(bmr * 1.2 * KCAL_ADJUST[p.build]);
}

/** Daily targets. Calories = base (yours if you set one) + what you burned today. */
export function foodTargets(p: Profile, burned: number, overrides: { protein?: number; kcal?: number } | undefined, today: Date) {
  return { protein: overrides?.protein || proteinTarget(p), kcal: to5((overrides?.kcal || baseCalories(p, today)) + burned) };
}
