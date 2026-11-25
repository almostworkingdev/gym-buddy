import type { PR, Session, SessionSummary, SetLog } from './types';
import { newId } from './units';

export type SessionAction =
  | { type: 'startFirstSet'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'addExercise'; exerciseId: string; now?: number }
  | { type: 'removeExercise'; logId: string }
  | { type: 'moveExercise'; logId: string; toIndex: number }
  | { type: 'addSet'; logId: string }
  | { type: 'updateSet'; logId: string; setId: string; patch: Partial<Omit<SetLog, 'id'>> }
  | { type: 'toggleSetDone'; logId: string; setId: string; now: number }
  | { type: 'removeSet'; logId: string; setId: string }
  | { type: 'replaceExercise'; logId: string; exerciseId: string; weightKg: number | null; weights?: (number | null)[] };

export function emptySet(): SetLog {
  return { id: newId(), weightKg: null, reps: null, durationSec: null, distanceKm: null, level: null, done: false };
}

export function createSession(gymId: string, now: number): Session {
  return { id: newId(), gymId, openedAt: now, pauses: [], exercises: [] };
}

export function isPaused(s: Session): boolean {
  const last = s.pauses[s.pauses.length - 1];
  return !!last && last.end === undefined;
}

function mapLog(s: Session, logId: string, f: (sets: SetLog[]) => SetLog[]): Session {
  return { ...s, exercises: s.exercises.map((l) => (l.id === logId ? { ...l, sets: f(l.sets) } : l)) };
}

export function reduceSession(s: Session, a: SessionAction): Session {
  switch (a.type) {
    case 'startFirstSet':
      return s.firstSetAt === undefined ? { ...s, firstSetAt: a.now } : s;
    case 'pause':
      return isPaused(s) || s.firstSetAt === undefined ? s : { ...s, pauses: [...s.pauses, { start: a.now }] };
    case 'resume': {
      if (!isPaused(s)) return s;
      const pauses = s.pauses.slice();
      pauses[pauses.length - 1] = { ...pauses[pauses.length - 1], end: a.now };
      return { ...s, pauses };
    }
    case 'addExercise': {
      // Picking the first exercise restarts setup time, so a workout left open doesn't count the wait.
      const openedAt = s.exercises.length === 0 && s.firstSetAt === undefined && a.now !== undefined ? a.now : s.openedAt;
      return { ...s, openedAt, exercises: [...s.exercises, { id: newId(), exerciseId: a.exerciseId, sets: [emptySet()] }] };
    }
    case 'removeExercise':
      return { ...s, exercises: s.exercises.filter((l) => l.id !== a.logId) };
    case 'moveExercise': {
      const from = s.exercises.findIndex((l) => l.id === a.logId);
      if (from < 0) return s;
      const list = s.exercises.slice();
      const [item] = list.splice(from, 1);
      list.splice(Math.max(0, Math.min(a.toIndex, list.length)), 0, item);
      return { ...s, exercises: list };
    }
    case 'addSet':
      return mapLog(s, a.logId, (sets) => {
        const prev = sets[sets.length - 1];
        return [...sets, prev ? { ...prev, id: newId(), done: false, completedAt: undefined } : emptySet()];
      });
    case 'updateSet':
      return mapLog(s, a.logId, (sets) => sets.map((x) => (x.id === a.setId ? { ...x, ...a.patch } : x)));
    case 'toggleSetDone': {
      const next = mapLog(s, a.logId, (sets) =>
        sets.map((x) => (x.id === a.setId ? { ...x, done: !x.done, completedAt: !x.done ? a.now : undefined } : x)),
      );
      return next.firstSetAt === undefined ? { ...next, firstSetAt: a.now } : next;
    }
    case 'removeSet':
      return mapLog(s, a.logId, (sets) => sets.filter((x) => x.id !== a.setId));
    case 'replaceExercise': {
      // Done sets stay with the old exercise; the undone ones move to the new one at its load.
      const i = s.exercises.findIndex((l) => l.id === a.logId);
      if (i < 0) return s;
      const old = s.exercises[i];
      const moved = old.sets.filter((x) => !x.done).map((x, j) => {
        const w = a.weights?.[j] !== undefined ? a.weights[j] : a.weightKg;
        return { ...x, weightKg: w, target: x.target && { ...x.target, weightKg: w } };
      });
      const fresh = { id: newId(), exerciseId: a.exerciseId, sets: moved.length ? moved : [emptySet()] };
      const done = old.sets.filter((x) => x.done);
      const list = s.exercises.slice();
      list.splice(i, 1, ...(done.length ? [{ ...old, sets: done }, fresh] : [fresh]));
      return { ...s, exercises: list };
    }
  }
}

/** A workout counts toward the week only if at least one set was ticked. */
export function countsTowardWeek(s: Session): boolean {
  return s.exercises.some((l) => l.sets.some((x) => x.done));
}

export function trainingMs(s: Session, now: number): number {
  if (s.firstSetAt === undefined) return 0;
  const end = s.finishedAt ?? now;
  let paused = 0;
  for (const p of s.pauses) paused += Math.max(0, Math.min(p.end ?? end, end) - p.start);
  return Math.max(0, end - s.firstSetAt - paused);
}

export function e1rm(weightKg: number, reps: number): number {
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

type Bests = { weight: number; e1rm: number; duration: number; distance: number };
const zero = (): Bests => ({ weight: 0, e1rm: 0, duration: 0, distance: 0 });

function bestsOf(sets: SetLog[], into: Bests): Bests {
  for (const x of sets) {
    if (!x.done) continue;
    if (x.weightKg !== null && x.reps !== null && x.reps > 0) {
      into.weight = Math.max(into.weight, x.weightKg);
      into.e1rm = Math.max(into.e1rm, e1rm(x.weightKg, x.reps));
    }
    if (x.durationSec !== null) into.duration = Math.max(into.duration, x.durationSec);
    if (x.distanceKm !== null) into.distance = Math.max(into.distance, x.distanceKm);
  }
  return into;
}

export function bestsByExercise(history: Session[]): Map<string, Bests> {
  const m = new Map<string, Bests>();
  for (const s of history) for (const l of s.exercises) m.set(l.exerciseId, bestsOf(l.sets, m.get(l.exerciseId) ?? zero()));
  return m;
}

export function lastPerformance(history: Session[], exerciseId: string): SetLog[] | null {
  for (const s of history) {
    const log = s.exercises.find((l) => l.exerciseId === exerciseId && l.sets.some((x) => x.done));
    if (log) return log.sets.filter((x) => x.done);
  }
  return null;
}

export function summarizeSession(s: Session, history: Session[], now: number): SessionSummary {
  let volumeKg = 0;
  let setsDone = 0;
  for (const l of s.exercises) {
    for (const x of l.sets) {
      if (!x.done) continue;
      setsDone += 1;
      if (x.weightKg !== null && x.reps !== null) volumeKg += x.weightKg * x.reps;
    }
  }
  const past = bestsByExercise(history.filter((h) => h.id !== s.id));
  const prs: PR[] = [];
  const thisBests = new Map<string, Bests>();
  for (const l of s.exercises) thisBests.set(l.exerciseId, bestsOf(l.sets, thisBests.get(l.exerciseId) ?? zero()));
  for (const [exerciseId, b] of thisBests) {
    const p = past.get(exerciseId);
    if (!p) continue;
    if (b.weight > p.weight) prs.push({ exerciseId, kind: 'weight', value: b.weight });
    else if (b.e1rm > p.e1rm) prs.push({ exerciseId, kind: 'e1rm', value: Math.round(b.e1rm * 10) / 10 });
    if (b.distance > p.distance) prs.push({ exerciseId, kind: 'distance', value: b.distance });
    if (b.duration > p.duration) prs.push({ exerciseId, kind: 'duration', value: b.duration });
  }
  const end = s.finishedAt ?? now;
  const t = trainingMs(s, now);
  return { trainingMs: t, setupAndPauseMs: Math.max(0, end - s.openedAt - t), volumeKg, setsDone, prs };
}
