import { availableExercises, getExercise } from './catalog';
import { BUILD_PARAMS, resolveSlot, setsFor } from './program';
import { emptySet } from './session';
import type { Exercise, ExerciseLog, Gym, Intensity, Profile, RoutineDay, Target, Training } from './types';
import { newId } from './units';

const WORK_SEC = 45;
const CHANGEOVER_MIN = 2;

/** "I've still got more": the first routine slot whose exercise isn't in the session yet. */
export function nextExtraExercise(day: RoutineDay, inSession: Set<string>, gym: Gym, injuries: Profile['injuries'], custom: Exercise[]): string | null {
  for (const s of day.slots) {
    const id = resolveSlot(s.slot, s.exerciseId || null, gym, injuries, custom);
    if (id && !inSession.has(id)) return id;
  }
  return null;
}

/** Load factor for set i of n at an intensity (Easy 0.85, Build-up ramp, else 1). */
export function intensityFactor(intensity: Intensity, i: number, n: number): number {
  return intensity === 'easy' ? 0.85 : intensity === 'buildup' ? buildUpFactor(i, n) : 1;
}

export function roundLoad(kg: number): number {
  return Math.max(0, Math.round(kg / 2.5) * 2.5);
}

/** Build-up: load factor rises linearly from 0.75 on the first set to 1.05 on the last. */
export function buildUpFactor(setIndex: number, setCount: number): number {
  if (setCount <= 1) return 1.05;
  return Math.round((0.75 + (0.3 * setIndex) / (setCount - 1)) * 100) / 100;
}

function minutesFor(log: ExerciseLog, kind: Exercise['kind'] | undefined, restSec: number): number {
  if (kind === 'cardio') return log.sets.reduce((a, s) => a + (s.durationSec ?? 0), 0) / 60;
  return (log.sets.length * (WORK_SEC + restSec)) / 60 + CHANGEOVER_MIN;
}

export function estimateMinutes(logs: ExerciseLog[], restSec: number, custom: Exercise[] = []): number {
  return logs.reduce((a, l) => a + minutesFor(l, getExercise(l.exerciseId, custom)?.kind, restSec), 0);
}

type Args = {
  day: RoutineDay; gym: Gym; profile: Profile; intensity: Intensity;
  targets: Record<string, Target>; training: Training; custom: Exercise[];
  /** Easing back in: lighter weights / fewer sets (see warmup.ts COMEBACK). */
  comeback?: { load: number; setDelta: number };
};

export function prescribeSession({ day, gym, profile, intensity, targets, training, custom, comeback }: Args) {
  const p = BUILD_PARAMS[profile.build];
  const base = setsFor(profile.build, profile.experience);
  const setCount = Math.max(2, (intensity === 'easy' ? Math.max(2, base - 1) : intensity === 'medium' ? base : base + 1) + (comeback?.setDelta ?? 0));
  const swaps: { from: string; to: string }[] = [];
  const skipped: string[] = [];
  const used = new Set<string>();
  const exercises: ExerciseLog[] = [];

  // Cardio finisher first, so its time is reserved when fitting the strength work.
  let finisher: ExerciseLog | null = null;
  if (day.finisherMin > 0) {
    const cardio = availableExercises(gym, profile.injuries, []).find((e) => e.kind === 'cardio');
    if (cardio) finisher = { id: newId(), exerciseId: cardio.id, sets: [{ ...emptySet(), durationSec: day.finisherMin * 60 }] };
  }
  let minutes = finisher ? day.finisherMin : 0;

  for (const slot of day.slots) {
    const id = resolveSlot(slot.slot, slot.exerciseId || null, gym, profile.injuries, custom, used);
    if (!id) { if (slot.exerciseId) skipped.push(slot.exerciseId); continue; }
    const ex = getExercise(id, custom);
    if (!ex) continue;
    used.add(id);
    const t = targets[id];
    const working = ex.kind === 'strength' && t?.weightKg != null ? roundLoad(t.weightKg * (comeback?.load ?? 1)) : null;
    const reps = intensity === 'easy' ? p.repLow : t?.reps ?? p.repTarget;
    const sets = Array.from({ length: setCount }, (_, i) => {
      const factor = intensityFactor(intensity, i, setCount);
      const weightKg = working === null ? null : roundLoad(working * factor);
      return { ...emptySet(), weightKg, reps, target: { weightKg, reps } };
    });
    const log: ExerciseLog = { id: newId(), exerciseId: id, sets };
    const add = minutesFor(log, ex.kind, p.restSec);
    if (exercises.length >= 2 && minutes + add > training.targetMinutes) break;
    if (slot.exerciseId && slot.exerciseId !== id) swaps.push({ from: slot.exerciseId, to: id });
    exercises.push(log);
    minutes += add;
  }
  if (finisher) exercises.push(finisher);
  const plannedSets = exercises.reduce((a, l) => a + l.sets.length, 0);
  return { exercises, plannedSets, swaps, skipped };
}
