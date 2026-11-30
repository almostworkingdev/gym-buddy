import { roundLoad } from './prescription';
import type { Muscle, Session } from './types';

/** Warm-ups and "easing back in" after a break. */
export type WarmupStep = { name: string; seconds: number; howTo: string };

const DAY = 86_400_000;

/** Ramp-up sets before the first heavy lift: 50 % × 8, 70 % × 5, 85 % × 2. Not logged as work. */
export function warmupSets(workingKg: number | null): { weightKg: number; reps: number }[] {
  if (!workingKg || workingKg <= 0) return [];
  if (workingKg < 20) return [{ weightKg: Math.max(2.5, roundLoad(workingKg * 0.4)), reps: 10 }];
  return [[0.5, 8], [0.7, 5], [0.85, 2]].map(([f, reps]) => ({ weightKg: roundLoad(workingKg * f), reps }));
}

const MOVES: Record<'upper' | 'pull' | 'legs' | 'core', WarmupStep[]> = {
  upper: [
    { name: 'Arm circles', seconds: 30, howTo: 'Small circles growing bigger, forwards then backwards.' },
    { name: 'Band pull-aparts or wall slides', seconds: 45, howTo: 'Squeeze your shoulder blades together, slow and controlled.' },
    { name: 'Wall or incline push-ups', seconds: 45, howTo: 'Easy reps, full range — just getting blood into the chest and arms.' },
  ],
  pull: [
    { name: 'Arm swings across the body', seconds: 30, howTo: 'Hug yourself, then open wide. Relaxed and loose.' },
    { name: 'Cat–cow', seconds: 45, howTo: 'On hands and knees, round then arch your back slowly.' },
  ],
  legs: [
    { name: 'Leg swings', seconds: 45, howTo: 'Hold something, swing each leg forwards/back, then side to side.' },
    { name: 'Bodyweight squats', seconds: 45, howTo: 'Slow squats to a comfortable depth, chest up.' },
    { name: 'Hip circles and walking lunges', seconds: 45, howTo: 'Big slow hip circles, then a few easy lunges each side.' },
  ],
  core: [
    { name: 'Dead bugs', seconds: 30, howTo: 'On your back, lower opposite arm and leg slowly, keep your lower back down.' },
  ],
};

/** 5–8 minute routine: easy cardio, then dynamic moves for today's muscles. Longer cardio when easing back in. */
export function warmupRoutine(muscles: Muscle[], comeback: boolean): WarmupStep[] {
  const has = (...m: Muscle[]) => m.some((x) => muscles.includes(x));
  const steps: WarmupStep[] = [{
    name: 'Easy cardio', seconds: comeback ? 300 : 180,
    howTo: 'Bike, treadmill walk or brisk marching. You should be able to talk easily — warm, not tired.',
  }];
  if (has('chest', 'shoulders', 'triceps')) steps.push(...MOVES.upper);
  if (has('back', 'biceps')) steps.push(...MOVES.pull);
  if (has('quads', 'hamstrings', 'glutes', 'calves')) steps.push(...MOVES.legs);
  if (has('core') || steps.length < 3) steps.push(...MOVES.core);
  // Keep it to about 8 minutes: drop the last moves if a full-body day runs long.
  while (steps.reduce((a, s) => a + s.seconds, 0) > (comeback ? 600 : 480) && steps.length > 2) steps.splice(steps.length - 1, 1);
  return steps;
}

/** Week 1: 60 % weights, one set fewer. Week 2: 80 % weights. Then back to normal. */
export const COMEBACK = { 1: { load: 0.6, setDelta: -1 }, 2: { load: 0.8, setDelta: 0 } } as const;

/** Someone with history who hasn't trained for 14+ days. (New users are asked at setup.) */
export function needsComeback(sessions: Session[], now: number): boolean {
  if (!sessions.length) return false;
  const last = Math.max(...sessions.map((s) => s.finishedAt ?? s.openedAt));
  return now - last >= 14 * DAY;
}

export function comebackWeek(c: { startedAt: number } | undefined, now: number): 1 | 2 | null {
  if (!c) return null;
  const days = (now - c.startedAt) / DAY;
  return days < 7 ? 1 : days < 14 ? 2 : null;
}
