import {
  createSession, e1rm, isPaused, lastPerformance, reduceSession, summarizeSession, trainingMs,
} from '@/domain/session';
import type { Session, SetLog } from '@/domain/types';

const set = (p: Partial<SetLog>): SetLog => ({
  id: Math.random().toString(36), weightKg: null, reps: null, durationSec: null,
  distanceKm: null, level: null, done: true, ...p,
});
const finished = (exercises: [string, SetLog[]][], at: number): Session => ({
  id: `s${at}`, gymId: 'g', openedAt: at, firstSetAt: at, pauses: [], finishedAt: at + 1,
  exercises: exercises.map(([exerciseId, sets], i) => ({ id: `l${at}${i}`, exerciseId, sets })),
});

describe('timing', () => {
  it('is 0 before the first set starts', () => {
    expect(trainingMs(createSession('g', 0), 500_000)).toBe(0);
  });
  it('excludes setup and pauses', () => {
    let s = createSession('g', 0);
    s = reduceSession(s, { type: 'startFirstSet', now: 60_000 });
    s = reduceSession(s, { type: 'pause', now: 600_000 });
    s = reduceSession(s, { type: 'resume', now: 660_000 });
    expect(trainingMs(s, 1_260_000)).toBe(1_140_000);
  });
  it('freezes while paused', () => {
    let s = reduceSession(createSession('g', 0), { type: 'startFirstSet', now: 0 });
    s = reduceSession(s, { type: 'pause', now: 100 });
    expect(trainingMs(s, 5_000)).toBe(100);
  });
  it('survives a JSON round trip (app restart)', () => {
    let s = reduceSession(createSession('g', 0), { type: 'startFirstSet', now: 1_000 });
    s = reduceSession(s, { type: 'pause', now: 2_000 });
    expect(trainingMs(JSON.parse(JSON.stringify(s)), 9_000)).toBe(trainingMs(s, 9_000));
  });
  it('ignores pause while paused and resume while running', () => {
    let s = reduceSession(createSession('g', 0), { type: 'startFirstSet', now: 0 });
    const r = reduceSession(s, { type: 'resume', now: 10 });
    expect(r).toEqual(s);
    s = reduceSession(s, { type: 'pause', now: 10 });
    expect(reduceSession(s, { type: 'pause', now: 20 })).toEqual(s);
    expect(isPaused(s)).toBe(true);
  });
});

describe('editing', () => {
  it('adds an exercise with one empty set', () => {
    const s = reduceSession(createSession('g', 0), { type: 'addExercise', exerciseId: 'bench_press' });
    expect(s.exercises).toHaveLength(1);
    expect(s.exercises[0].sets).toHaveLength(1);
    expect(s.exercises[0].sets[0].done).toBe(false);
  });
  it('addSet copies the previous values, not done', () => {
    let s = reduceSession(createSession('g', 0), { type: 'addExercise', exerciseId: 'x' });
    const log = s.exercises[0];
    s = reduceSession(s, { type: 'updateSet', logId: log.id, setId: log.sets[0].id, patch: { weightKg: 60, reps: 8, done: true } });
    s = reduceSession(s, { type: 'addSet', logId: log.id });
    const added = s.exercises[0].sets[1];
    expect([added.weightKg, added.reps, added.done]).toEqual([60, 8, false]);
    expect(added.id).not.toBe(s.exercises[0].sets[0].id);
  });
  it('first ticked set starts the clock if not started', () => {
    let s = reduceSession(createSession('g', 0), { type: 'addExercise', exerciseId: 'x' });
    const log = s.exercises[0];
    s = reduceSession(s, { type: 'toggleSetDone', logId: log.id, setId: log.sets[0].id, now: 5_000 });
    expect(s.firstSetAt).toBe(5_000);
    expect(s.exercises[0].sets[0].completedAt).toBe(5_000);
  });
  it('moves and removes exercises', () => {
    let s = createSession('g', 0);
    s = reduceSession(s, { type: 'addExercise', exerciseId: 'a' });
    s = reduceSession(s, { type: 'addExercise', exerciseId: 'b' });
    s = reduceSession(s, { type: 'moveExercise', logId: s.exercises[1].id, toIndex: 0 });
    expect(s.exercises.map((e) => e.exerciseId)).toEqual(['b', 'a']);
    s = reduceSession(s, { type: 'removeExercise', logId: s.exercises[0].id });
    expect(s.exercises.map((e) => e.exerciseId)).toEqual(['a']);
  });
});

describe('summary', () => {
  it('counts volume only from complete done sets, never NaN', () => {
    const s = { ...finished([['bench_press', [
      set({ weightKg: 60, reps: 10 }), set({ weightKg: 60 }), set({ reps: 8 }),
      set({ weightKg: 80, reps: 5, done: false }),
    ]]], 0) };
    const sum = summarizeSession(s, [], 10);
    expect(sum.volumeKg).toBe(600);
    expect(sum.setsDone).toBe(3);
    expect(Number.isNaN(sum.trainingMs)).toBe(false);
  });
  it('reports a weight PR against history', () => {
    const history = [finished([['bench_press', [set({ weightKg: 80, reps: 5 })]]], 0)];
    const s = finished([['bench_press', [set({ weightKg: 85, reps: 3 })]]], 100);
    expect(summarizeSession(s, history, 200).prs).toContainEqual({ exerciseId: 'bench_press', kind: 'weight', value: 85 });
  });
  it('reports no PR for a first-ever exercise', () => {
    const s = finished([['bench_press', [set({ weightKg: 85, reps: 3 })]]], 100);
    expect(summarizeSession(s, [], 200).prs).toEqual([]);
  });
  it('reports a cardio distance PR and adds no volume', () => {
    const history = [finished([['run_outside', [set({ durationSec: 1500, distanceKm: 4 })]]], 0)];
    const s = finished([['run_outside', [set({ durationSec: 1200, distanceKm: 5 })]]], 100);
    const sum = summarizeSession(s, history, 200);
    expect(sum.prs).toContainEqual({ exerciseId: 'run_outside', kind: 'distance', value: 5 });
    expect(sum.volumeKg).toBe(0);
  });
  it('splits setup+pause from training time', () => {
    let s = reduceSession(createSession('g', 0), { type: 'startFirstSet', now: 60_000 });
    s = { ...s, finishedAt: 3_660_000 };
    const sum = summarizeSession(s, [], 9_999_999);
    expect(sum.trainingMs).toBe(3_600_000);
    expect(sum.setupAndPauseMs).toBe(60_000);
  });
});

describe('helpers', () => {
  it('e1rm uses Epley', () => {
    expect(e1rm(100, 10)).toBeCloseTo(133.33, 2);
    expect(e1rm(100, 1)).toBe(100);
  });
  it('lastPerformance returns done sets from the newest session', () => {
    const older = finished([['bench_press', [set({ weightKg: 50, reps: 10 })]]], 0);
    const newer = finished([['bench_press', [set({ weightKg: 60, reps: 8 }), set({ weightKg: 70, reps: 1, done: false })]]], 100);
    const last = lastPerformance([newer, older], 'bench_press');
    expect(last?.map((x) => x.weightKg)).toEqual([60]);
    expect(lastPerformance([newer], 'squat')).toBeNull();
  });
});

it('replaceExercise swaps the exercise, drops its done sets and resets undone weights', () => {
  let s = reduceSession(createSession('g', 0), { type: 'addExercise', exerciseId: 'bench_press' });
  const log = s.exercises[0];
  s = reduceSession(s, { type: 'updateSet', logId: log.id, setId: log.sets[0].id, patch: { weightKg: 60, reps: 10, done: true } });
  s = reduceSession(s, { type: 'addSet', logId: log.id });
  s = reduceSession(s, { type: 'replaceExercise', logId: log.id, exerciseId: 'db_bench_press', weightKg: 22.5 });
  const r = s.exercises[0];
  expect(r.exerciseId).toBe('db_bench_press');
  expect(r.sets.map((x) => [x.weightKg, x.done])).toEqual([[22.5, false]]);
});
