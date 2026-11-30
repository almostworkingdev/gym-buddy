import { suggestBuild } from './body';
import { navyBodyFat } from './progress';
import type { BodyLog, BuildId, MeasureKey, Profile, Sex } from './types';

/** Reads someone's build from body fat and muscle (tape measure), not BMI. All values are estimates. */
export type FatBand = 'lean' | 'average' | 'high';
export type MuscleBand = 'low' | 'trained' | 'high';
export interface BodyCheck {
  bodyFat: number | null; ffmi: number | null; waistToHeight: number | null;
  fat: FatBand | null; muscle: MuscleBand | null; suggested: BuildId; rough: boolean;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Fat-free mass index, normalised to 1.8 m. */
export function ffmi(weightKg: number, heightCm: number, bodyFatPct: number): number {
  const h = heightCm / 100;
  return r1((weightKg * (1 - bodyFatPct / 100)) / (h * h) + 6.1 * (1.8 - h));
}

export const waistToHeight = (waistCm: number, heightCm: number) => Math.round((waistCm / heightCm) * 100) / 100;

export function fatBand(sex: Sex, bf: number): FatBand {
  const [lean, high] = sex === 'male' ? [15, 22] : [23, 30];
  return bf < lean ? 'lean' : bf > high ? 'high' : 'average';
}

export function muscleBand(sex: Sex, f: number): MuscleBand {
  const [low, high] = sex === 'male' ? [19, 22] : [15, 18];
  return f < low ? 'low' : f > high ? 'high' : 'trained';
}

export function suggestFromBands(fat: FatBand, muscle: MuscleBand): BuildId {
  if (fat === 'high') return 'cut';
  if (muscle === 'low') return 'muscle';
  return fat === 'lean' ? 'strength' : 'lean';
}

export function latestMeasures(logs: BodyLog[]): Partial<Record<MeasureKey, number>> {
  const out: Partial<Record<MeasureKey, number>> = {};
  for (const l of [...logs].sort((a, b) => b.at - a.at)) {
    for (const [k, v] of Object.entries(l.cm ?? {}) as [MeasureKey, number][]) if (v && out[k] === undefined) out[k] = v;
  }
  return out;
}

export function bodyCheck(p: Profile, logs: BodyLog[]): BodyCheck {
  const cm = latestMeasures(logs);
  const bfRaw = navyBodyFat(p.sex, p.heightCm, cm);
  const bodyFat = bfRaw === null || !Number.isFinite(bfRaw) ? null : r1(bfRaw);
  const whtr = cm.waist ? waistToHeight(cm.waist, p.heightCm) : null;
  if (bodyFat === null) return { bodyFat: null, ffmi: null, waistToHeight: whtr, fat: null, muscle: null, suggested: suggestBuild(p), rough: true };
  const f = ffmi(p.weightKg, p.heightCm, bodyFat);
  const fat = fatBand(p.sex, bodyFat);
  const muscle = muscleBand(p.sex, f);
  return { bodyFat, ffmi: f, waistToHeight: whtr, fat, muscle, suggested: suggestFromBands(fat, muscle), rough: false };
}
