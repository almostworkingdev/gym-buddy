import { getExercise } from './catalog';
import { roundLoad } from './prescription';
import { BUILD_PARAMS, SLOTS } from './program';
import type { BuildId, Exercise, Session, SessionPlan, SetLog, Target, Training } from './types';

const COMPOUND = new Set(Object.values(SLOTS).filter((s) => s.compound).flatMap((s) => s.candidates));
const RAISES = new Set(['medium', 'hard']);

const hitTarget = (s: SetLog, fallbackReps: number) =>
  s.done && s.reps !== null && s.reps >= (s.target?.reps ?? fallbackReps) &&
  (s.target?.weightKg == null || (s.weightKg ?? 0) >= s.target.weightKg);

/** Updates per-exercise working targets after a planned session (see Plan 2 "Training rules"). */
export function applyProgression(session: Session, targets: Record<string, Target>, build: BuildId, custom: Exercise[]): Record<string, Target> {
  if (!session.plan) return targets;
  const p = BUILD_PARAMS[build];
  const tests = RAISES.has(session.plan.intensity);
  const next = { ...targets };
  for (const log of session.exercises) {
    const ex = getExercise(log.exerciseId, custom);
    if (!ex || ex.kind === 'cardio' || log.sets.length === 0) continue;
    const done = log.sets.filter((s) => s.done && s.reps !== null && s.reps > 0);
    // Never reached (e.g. finished early): no evidence either way.
    if (!log.sets.some((s) => s.done)) continue;
    const t = targets[log.exerciseId];
    const heaviest = Math.max(0, ...done.map((s) => s.weightKg ?? 0));
    if (ex.kind === 'strength' && t && t.weightKg === null && heaviest > 0) {
      // Target was started without a weight: adopt the first real one.
      next[log.exerciseId] = { ...t, weightKg: heaviest, failStreak: 0 };
      continue;
    }
    if (!t) {
      if (done.length === 0) continue;
      if (ex.kind === 'strength') {
        if (heaviest <= 0) continue; // wait until a weight is logged
        next[log.exerciseId] = { weightKg: heaviest, reps: p.repTarget, failStreak: 0 };
      } else {
        const best = Math.max(...done.map((s) => s.reps ?? 0));
        next[log.exerciseId] = { weightKg: null, reps: Math.min(p.repHigh + 5, Math.max(p.repLow, best)), failStreak: 0 };
      }
      continue;
    }
    if (!tests) continue;
    // After an early finish only the sets actually done are judged.
    const judged = session.plan.endedEarly ? log.sets.filter((s) => s.done) : log.sets;
    const allHit = judged.every((s) => hitTarget(s, t.reps));
    if (allHit) {
      next[log.exerciseId] = raiseTarget(t, ex.id, build);
    } else {
      const streak = t.failStreak + 1;
      next[log.exerciseId] = streak >= 2 ? lowerTarget(t) : { ...t, failStreak: streak };
    }
  }
  return next;
}

/** One step up: load step for weighted targets (5 kg on compounds for strength), else +1 rep. */
export function raiseTarget(t: Target, exerciseId: string, build: BuildId): Target {
  const p = BUILD_PARAMS[build];
  if (t.weightKg !== null) return { ...t, weightKg: t.weightKg + (COMPOUND.has(exerciseId) ? p.stepCompound : p.stepOther), failStreak: 0 };
  return { ...t, reps: Math.min(p.repHigh + 5, t.reps + 1), failStreak: 0 };
}

export function lowerTarget(t: Target): Target {
  if (t.weightKg === null) return { ...t, reps: Math.max(1, t.reps - 1), failStreak: 0 };
  return { ...t, weightKg: roundLoad(t.weightKg * 0.9), failStreak: 0 };
}

/** Learns session length from how planned sessions actually went. */
export function adjustTraining(training: Training, plan: SessionPlan, setsDone: number): Training {
  const ratio = plan.plannedSets > 0 ? setsDone / plan.plannedSets : 1;
  const recent = [{ ratio, wantedMore: !!plan.wantedMore }, ...training.recent].slice(0, 3);
  if (recent.filter((r) => r.ratio < 0.7).length >= 2) {
    return { targetMinutes: Math.max(30, training.targetMinutes - 10), recent: [] };
  }
  if (recent.filter((r) => r.wantedMore).length >= 2) {
    return { targetMinutes: Math.min(90, training.targetMinutes + 10), recent: [] };
  }
  return { ...training, recent };
}

/** For Build-up sessions: first and last done load relative to the working target. */
export function intensityReached(session: Session, targets: Record<string, Target>): { startFactor: number; endFactor: number } | null {
  if (session.plan?.intensity !== 'buildup') return null;
  const factors: number[] = [];
  for (const log of session.exercises) {
    const working = targets[log.exerciseId]?.weightKg;
    if (!working) continue;
    for (const s of log.sets) if (s.done && s.weightKg !== null) factors.push(s.weightKg / working);
  }
  if (factors.length === 0) return null;
  const r = (n: number) => Math.round(n * 100) / 100;
  return { startFactor: r(factors[0]), endFactor: r(factors[factors.length - 1]) };
}
