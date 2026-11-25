import { adjustTraining, applyProgression, intensityReached, lowerTarget } from '@/domain/progression';
import { summarizeSession } from '@/domain/session';
import type { Intensity, Session, SetLog, Target } from '@/domain/types';

const set = (w: number | null, r: number | null, tw: number | null = w, tr: number | null = 10, done = true): SetLog => ({
  id: Math.random().toString(36), weightKg: w, reps: r, durationSec: null, distanceKm: null, level: null, done, target: { weightKg: tw, reps: tr },
});
const sess = (intensity: Intensity, logs: [string, SetLog[]][]): Session => ({
  id: 's', gymId: 'g', openedAt: 0, firstSetAt: 0, finishedAt: 1, pauses: [],
  exercises: logs.map(([exerciseId, sets], i) => ({ id: `l${i}`, exerciseId, sets })),
  plan: { routineDayId: 'd', intensity, targetMinutes: 60, plannedSets: 3 },
});
const bench: Record<string, Target> = { bench_press: { weightKg: 60, reps: 10, failStreak: 0 } };

it('adds a load step when every set hits target', () => {
  const r = applyProgression(sess('medium', [['bench_press', [set(60, 10), set(60, 10), set(60, 11)]]]), bench, 'muscle', []);
  expect(r.bench_press).toEqual({ weightKg: 62.5, reps: 10, failStreak: 0 });
});
it('adds 5 kg on compound lifts for the strength build', () => {
  const t = { back_squat: { weightKg: 100, reps: 5, failStreak: 0 } };
  const r = applyProgression(sess('hard', [['back_squat', [set(100, 5, 100, 5), set(100, 5, 100, 5)]]]), t, 'strength', []);
  expect(r.back_squat.weightKg).toBe(105);
});
it('counts a miss, then deloads after two', () => {
  const miss = sess('medium', [['bench_press', [set(60, 10), set(60, 8)]]]);
  const once = applyProgression(miss, bench, 'muscle', []);
  expect(once.bench_press).toEqual({ weightKg: 60, reps: 10, failStreak: 1 });
  expect(applyProgression(miss, once, 'muscle', []).bench_press).toEqual({ weightKg: 55, reps: 10, failStreak: 0 });
});
it('never raises targets on easy or build-up days', () => {
  for (const i of ['easy', 'buildup'] as const) {
    expect(applyProgression(sess(i, [['bench_press', [set(60, 10)]]]), bench, 'muscle', []).bench_press.weightKg).toBe(60);
  }
});
it('starts a target from the heaviest set the first time', () => {
  const r = applyProgression(sess('medium', [['db_curl', [set(10, 12, null, 10), set(12.5, 9, null, 10)]]]), {}, 'muscle', []);
  expect(r.db_curl).toEqual({ weightKg: 12.5, reps: 10, failStreak: 0 });
});
it('adds a rep for bodyweight exercises', () => {
  const t = { push_up: { weightKg: null, reps: 10, failStreak: 0 } };
  expect(applyProgression(sess('medium', [['push_up', [set(null, 10, null, 10)]]]), t, 'muscle', []).push_up.reps).toBe(11);
});
it('ignores sets with no reps and never makes NaN', () => {
  const r = applyProgression(sess('medium', [['bench_press', [set(60, null), set(null, null)]]]), bench, 'muscle', []);
  expect(r.bench_press.failStreak).toBe(1);
  expect(JSON.stringify(r)).not.toContain('NaN');
});
it('leaves freestyle sessions alone', () => {
  const s = { ...sess('medium', [['bench_press', [set(60, 10)]]]), plan: undefined };
  expect(applyProgression(s, bench, 'muscle', [])).toBe(bench);
});
it('lowerTarget drops 10%', () => {
  expect(lowerTarget({ weightKg: 60, reps: 10, failStreak: 1 })).toEqual({ weightKg: 55, reps: 10, failStreak: 0 });
  expect(lowerTarget({ weightKg: null, reps: 10, failStreak: 0 }).reps).toBe(9);
});

describe('adjustTraining', () => {
  const plan = { routineDayId: 'd', intensity: 'medium' as const, targetMinutes: 60, plannedSets: 10 };
  it('shortens after repeated early finishes', () => {
    let t = { targetMinutes: 60, recent: [] as { ratio: number; wantedMore: boolean }[] };
    t = adjustTraining(t, plan, 5);
    expect(t.targetMinutes).toBe(60);
    t = adjustTraining(t, plan, 6);
    expect(t.targetMinutes).toBe(50);
  });
  it('lengthens when they keep wanting more, capped', () => {
    let t = { targetMinutes: 85, recent: [] as { ratio: number; wantedMore: boolean }[] };
    t = adjustTraining(t, { ...plan, wantedMore: true }, 10);
    t = adjustTraining(t, { ...plan, wantedMore: true }, 10);
    expect(t.targetMinutes).toBe(90);
    expect(t.recent).toHaveLength(0);
  });
  it('never goes below 30', () => {
    let t = { targetMinutes: 30, recent: [] as { ratio: number; wantedMore: boolean }[] };
    t = adjustTraining(t, plan, 1); t = adjustTraining(t, plan, 1);
    expect(t.targetMinutes).toBe(30);
  });
});

it('reveals how far a build-up went', () => {
  const s = sess('buildup', [['bench_press', [set(75, 10, 75), set(85, 10, 85), set(95, 10, 95), set(105, 10, 105)]]]);
  expect(intensityReached(s, { bench_press: { weightKg: 100, reps: 10, failStreak: 0 } })).toEqual({ startFactor: 0.75, endFactor: 1.05 });
  expect(summarizeSession(s, [], 1).buildUp).toBeUndefined();
});
