import type { BuildId, Experience, Profile } from './types';

const DOB_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Whole years between dob (YYYY-MM-DD) and today; NaN for malformed input. */
export function ageOn(dob: string, today: Date): number {
  const m = DOB_RE.exec(dob);
  if (!m) return NaN;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let age = today.getFullYear() - y;
  const beforeBirthday =
    today.getMonth() + 1 < mo || (today.getMonth() + 1 === mo && today.getDate() < d);
  if (beforeBirthday) age -= 1;
  return age;
}

export function isAdult(dob: string, today: Date): boolean {
  const age = ageOn(dob, today);
  return Number.isFinite(age) && age >= 18;
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export type BmiCategory = 'under' | 'healthy' | 'over' | 'obese';
export function bmiCategory(value: number): BmiCategory {
  if (value < 18.5) return 'under';
  if (value < 25) return 'healthy';
  if (value < 30) return 'over';
  return 'obese';
}

export function suggestBuild(p: Pick<Profile, 'weightKg' | 'heightCm' | 'experience'>): BuildId {
  const cat = bmiCategory(bmi(p.weightKg, p.heightCm));
  if (cat === 'under') return 'muscle';
  if (cat === 'healthy') return p.experience === 'beginner' ? 'general' : 'muscle';
  return 'cut';
}

export const EXPERIENCE: Record<Experience, string> = { beginner: 'Just starting', intermediate: 'Been training a while', advanced: 'Experienced lifter' };

export const BUILDS: Record<BuildId, { name: string; blurb: string }> = {
  cut: { name: 'Lose fat (Cut)', blurb: 'Drop body fat. More sessions, moderate weights, higher reps, shorter rests.' },
  lean: { name: 'Lean & toned', blurb: 'A defined, athletic look. Weights mixed with conditioning.' },
  muscle: { name: 'Build muscle', blurb: 'Get bigger. Moderate weights, 8–12 reps, lots of quality sets.' },
  strength: { name: 'Get stronger', blurb: 'Lift heavier. Heavy weights, 3–6 reps, longer rests.' },
  general: { name: 'General fitness', blurb: 'Feel fitter overall. Balanced and beginner-friendly.' },
};
