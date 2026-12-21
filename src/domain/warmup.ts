import { roundLoad } from './prescription';
import type { Exercise, Muscle, Session } from './types';

/** Warm-ups and "easing back in" after a break. */
export type WarmupStep = { name: string; seconds: number; howTo: string };

const DAY = 86_400_000;

/** Ramp-up sets before the first heavy lift: 50 % × 8, 70 % × 5, 85 % × 2. Not logged as work. */
export function warmupSets(workingKg: number | null): { weightKg: number; reps: number }[] {
  if (!workingKg || workingKg <= 0) return [];
  if (workingKg < 20) return [{ weightKg: Math.max(2.5, roundLoad(workingKg * 0.4)), reps: 10 }];
  return [[0.5, 8], [0.7, 5], [0.85, 2]].map(([f, reps]) => ({ weightKg: roundLoad(workingKg * f), reps }));
}

/** Used when today's exercises have no prep move (a core-only day). */
const CORE_PREP: WarmupStep[] = [
  { name: 'Dead bugs', seconds: 30, howTo: 'On your back, lower opposite arm and leg slowly, keep your lower back down.' },
];

type Lift = { name: string; kind: Exercise['kind']; muscles: Muscle[] };

/** No earlier exercise today has worked this one's main muscle. */
function coldMain(list: Pick<Lift, 'muscles'>[], i: number): boolean {
  const main = list[i]?.muscles[0];
  return !!main && !list.slice(0, i).some((e) => e.muscles.includes(main));
}

/** A weighted lift whose main muscle is still cold: it gets warm-up sets. */
export function needsWarmup(list: Pick<Lift, 'kind' | 'muscles'>[], i: number): boolean {
  return list[i]?.kind === 'strength' && coldMain(list, i);
}

/** The light move that rehearses each main muscle. Core and cardio need none. */
const PREP: Partial<Record<Muscle, Omit<WarmupStep, 'name'> & { move: string }>> = {
  quads: { move: 'Bodyweight squats', seconds: 45, howTo: 'Slow squats to a comfortable depth, chest up.' },
  glutes: { move: 'Bodyweight squats', seconds: 45, howTo: 'Slow squats to a comfortable depth, chest up.' },
  hamstrings: { move: 'Hip hinges', seconds: 45, howTo: 'Hands on hips, push your hips back with a flat back, then stand tall.' },
  chest: { move: 'Wall or incline push-ups', seconds: 45, howTo: 'Easy reps, full range: blood into the chest and arms.' },
  shoulders: { move: 'Arm circles and wall slides', seconds: 45, howTo: 'Circles growing bigger, then slide your arms up a wall, slow.' },
  back: { move: 'Band pull-aparts or arm swings', seconds: 45, howTo: 'Squeeze your shoulder blades together, slow and controlled.' },
  biceps: { move: 'Arm circles', seconds: 30, howTo: 'Small circles growing bigger, forwards then backwards.' },
  triceps: { move: 'Arm circles', seconds: 30, howTo: 'Small circles growing bigger, forwards then backwards.' },
  calves: { move: 'Calf raises', seconds: 30, howTo: 'Slow raises onto your toes and back down.' },
};

/** About 5 minutes: easy cardio, then a light rehearsal for each of today's lifts. Longer when easing back in. */
export function warmupRoutine(exercises: Lift[], comeback: boolean): WarmupStep[] {
  const steps: WarmupStep[] = [{
    name: 'Easy cardio', seconds: comeback ? 300 : 150,
    howTo: 'Bike, treadmill walk or brisk marching. You should be able to talk easily: warm, not tired.',
  }];
  const cap = comeback ? 540 : 360;
  const used = new Set<string>();
  exercises.forEach((ex, i) => {
    const prep = coldMain(exercises, i) ? PREP[ex.muscles[0]] : undefined;
    if (!prep || used.has(prep.move) || steps.reduce((a, s) => a + s.seconds, 0) + prep.seconds > cap) return;
    used.add(prep.move);
    steps.push({ name: `${prep.move} · for ${ex.name}`, seconds: prep.seconds, howTo: prep.howTo });
  });
  if (steps.length === 1) steps.push(...CORE_PREP);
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
