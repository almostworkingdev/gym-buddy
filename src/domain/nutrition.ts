import { ageOn } from './body';
import type { BuildId, Profile } from './types';

const PROTEIN_PER_KG: Record<BuildId, number> = { cut: 2.2, lean: 2.0, muscle: 1.8, strength: 1.8, general: 1.6 };
const KCAL_ADJUST: Record<BuildId, number> = { cut: 0.8, lean: 1, muscle: 1.1, strength: 1, general: 1 };

const to5 = (n: number) => Math.round(n / 5) * 5;

export function proteinTarget(p: Profile): number {
  return to5(p.weightKg * PROTEIN_PER_KG[p.build]);
}

/** Mifflin–St Jeor BMR × activity from gym days, adjusted for build. An estimate. */
export function calorieTarget(p: Profile, gymDays: number, today: Date): number {
  const age = ageOn(p.dob, today);
  const years = Number.isFinite(age) ? age : 30;
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * years + (p.sex === 'female' ? -161 : 5);
  const activity = gymDays <= 2 ? 1.375 : gymDays <= 4 ? 1.55 : 1.725;
  return to5(bmr * activity * KCAL_ADJUST[p.build]);
}

export function foodTargets(p: Profile, gymDays: number, overrides: { protein?: number; kcal?: number } | undefined, today: Date) {
  return { protein: overrides?.protein || proteinTarget(p), kcal: overrides?.kcal || calorieTarget(p, gymDays, today) };
}
