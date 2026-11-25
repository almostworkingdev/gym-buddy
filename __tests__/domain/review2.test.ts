import { FULL_GYM_EQUIPMENT } from '@/domain/catalog';
import { nextExtraExercise } from '@/domain/prescription';
import { applyProgression } from '@/domain/progression';
import { createSession, reduceSession } from '@/domain/session';
import type { Gym, Intensity, RoutineDay, Session, SetLog, Target } from '@/domain/types';

const set = (w: number | null, r: number | null, done = true, tw: number | null = w, tr = 10): SetLog => ({
  id: Math.random().toString(36), weightKg: w, reps: r, durationSec: null, distanceKm: null, level: null, done, target: { weightKg: tw, reps: tr },
});
const sess = (logs: [string, SetLog[]][], intensity: Intensity = 'medium', endedEarly = false): Session => ({
  id: 's', gymId: 'g', openedAt: 0, firstSetAt: 0, finishedAt: 1, pauses: [],
  exercises: logs.map(([exerciseId, sets], i) => ({ id: `l${i}`, exerciseId, sets })),
  plan: { routineDayId: 'd', intensity, targetMinutes: 60, plannedSets: 6, ...(endedEarly ? { endedEarly } : {}) },
});

describe('review fixes: progression', () => {
  it('leaves exercises you never reached alone', () => {
    const t: Record<string, Target> = { lat_pulldown: { weightKg: 60, reps: 10, failStreak: 1 } };
    const r = applyProgression(sess([['lat_pulldown', [set(60, 10, false), set(60, 10, false)]]], 'medium', true), t, 'muscle', []);
    expect(r.lat_pulldown).toEqual(t.lat_pulldown);
  });
  it('after an early finish, judges only the sets actually done', () => {
    const t: Record<string, Target> = { bench_press: { weightKg: 60, reps: 10, failStreak: 0 } };
    const r = applyProgression(sess([['bench_press', [set(60, 10), set(60, 10, false)]]], 'medium', true), t, 'muscle', []);
    expect(r.bench_press.failStreak).toBe(0);
  });
  it('does not create a weight-less target for a strength exercise', () => {
    const r = applyProgression(sess([['bench_press', [set(null, 10, true, null)]]]), {}, 'muscle', []);
    expect(r.bench_press).toBeUndefined();
  });
  it('picks up the weight later when a target has none', () => {
    const t: Record<string, Target> = { bench_press: { weightKg: null, reps: 10, failStreak: 0 } };
    const r = applyProgression(sess([['bench_press', [set(60, 10, true, null)]]]), t, 'muscle', []);
    expect(r.bench_press).toEqual({ weightKg: 60, reps: 10, failStreak: 0 });
  });
  it('lighter than target does not count as hit', () => {
    const t: Record<string, Target> = { bench_press: { weightKg: 60, reps: 10, failStreak: 0 } };
    const r = applyProgression(sess([['bench_press', [set(20, 10, true, 60)]]]), t, 'muscle', []);
    expect(r.bench_press.weightKg).toBe(60);
    expect(r.bench_press.failStreak).toBe(1);
  });
});

describe('review fixes: still got more', () => {
  const gym: Gym = { id: 'g', name: 'Z', equipment: FULL_GYM_EQUIPMENT, isHome: false };
  const day: RoutineDay = { id: 'd', name: 'Full A', finisherMin: 0, slots: [
    { slot: 'squat', exerciseId: 'back_squat' }, { slot: 'h_push', exerciseId: 'bench_press' },
    { slot: 'v_pull', exerciseId: 'lat_pulldown' }, { slot: 'side_delt', exerciseId: 'lateral_raise' }, { slot: 'biceps', exerciseId: 'db_curl' },
  ] };
  it('adds the next unused slot, not another exercise for a slot already done', () => {
    expect(nextExtraExercise(day, new Set(['back_squat', 'bench_press', 'lat_pulldown', 'lateral_raise']), gym, [], [])).toBe('db_curl');
  });
  it('returns null when every slot is used', () => {
    expect(nextExtraExercise(day, new Set(['back_squat', 'bench_press', 'lat_pulldown', 'lateral_raise', 'db_curl']), gym, [], [])).toBeNull();
  });
});

it('swapping keeps sets already done under the old exercise', () => {
  let s = reduceSession(createSession('g', 0), { type: 'addExercise', exerciseId: 'bench_press' });
  const log = s.exercises[0];
  s = reduceSession(s, { type: 'updateSet', logId: log.id, setId: log.sets[0].id, patch: { weightKg: 60, reps: 10, done: true } });
  s = reduceSession(s, { type: 'addSet', logId: log.id });
  s = reduceSession(s, { type: 'replaceExercise', logId: log.id, exerciseId: 'db_bench_press', weightKg: 22.5 });
  expect(s.exercises.map((l) => [l.exerciseId, l.sets.map((x) => [x.weightKg, x.done])])).toEqual([
    ['bench_press', [[60, true]]],
    ['db_bench_press', [[22.5, false]]],
  ]);
});
