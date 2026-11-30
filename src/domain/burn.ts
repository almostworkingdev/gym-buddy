import { getExercise } from './catalog';
import { trainingMs } from './session';
import type { Exercise, Intensity, Session } from './types';

/** Calories burned: estimated from logged workouts, or real numbers from Health Connect. Estimates. */
const MET: Record<Intensity, number> = { easy: 3.5, medium: 5, buildup: 5, hard: 6 };
const CARDIO_MET = 7;
const FREESTYLE_MET = 5;

export function workoutBurn(s: Session, weightKg: number, custom: Exercise[]): number {
  const kinds = s.exercises.map((l) => getExercise(l.exerciseId, custom)?.kind);
  const cardio = kinds.length > 0 && kinds.filter((k) => k === 'cardio').length * 2 >= kinds.length;
  const met = cardio ? CARDIO_MET : s.plan ? MET[s.plan.intensity] : FREESTYLE_MET;
  const hours = trainingMs(s, s.finishedAt ?? s.openedAt) / 3_600_000;
  return Math.round(met * weightKg * hours);
}

export function dayBurn(sessions: Session[], day: Date, weightKg: number, custom: Exercise[], hc: { activeKcal: number } | null): { kcal: number; source: 'health' | 'workouts' } {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
  const kcal = sessions
    .filter((s) => { const t = s.finishedAt ?? s.openedAt; return t >= start && t < end; })
    .reduce((a, s) => a + workoutBurn(s, weightKg, custom), 0);
  // Health Connect wins only when it saw more (a phone without a watch can miss the gym session).
  if (hc && hc.activeKcal > kcal) return { kcal: Math.round(hc.activeKcal), source: 'health' };
  return { kcal, source: 'workouts' };
}
