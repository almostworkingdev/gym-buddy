import { BUILDS } from '@/domain/body';
import type { Goal, GoalPartKey } from '@/domain/types';

export const PART_LABEL: Record<GoalPartKey, string> = {
  bodyFat: 'Body fat', ffmi: 'Muscle (FFMI)', bench: 'Bench', squat: 'Squat', deadlift: 'Deadlift',
  weeks: 'Weeks with 3+ workouts', waistToHeight: 'Waist-to-height',
};

export function partValue(key: GoalPartKey, v: number | null): string {
  if (v === null) return '—';
  if (key === 'bodyFat') return `${v}%`;
  if (key === 'bench' || key === 'squat' || key === 'deadlift') return `${v}× bodyweight`;
  return String(v);
}

export const goalName = (g: Goal) => `${BUILDS[g.build].name}${g.stage > 1 ? ` (stage ${g.stage})` : ''}`;

/** "Halfway to my cut" style headline for a milestone. */
export function milestoneHeadline(g: Goal, m: number): string {
  const name = BUILDS[g.build].name.toLowerCase();
  if (m >= 100) return g.mode === 'stay' ? `Reached my goal: ${name}` : `Stage ${g.stage - 1} done: ${name}`;
  if (m === 50) return `Halfway to my goal: ${name}`;
  return `${m}% of the way: ${name}`;
}
