import { getExercise } from '@/domain/catalog';
import { comebackWeek, COMEBACK, needsComeback, needsWarmup, warmupRoutine, warmupSets } from '@/domain/warmup';
import { sessionWith } from '../../test-utils/session';

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 1, 12).getTime();

it('warm-up sets ramp to the working weight (50/70/85 %), rounded to 2.5 kg', () => {
  expect(warmupSets(100)).toEqual([{ weightKg: 50, reps: 8 }, { weightKg: 70, reps: 5 }, { weightKg: 85, reps: 2 }]);
  expect(warmupSets(60)).toEqual([{ weightKg: 30, reps: 8 }, { weightKg: 42.5, reps: 5 }, { weightKg: 50, reps: 2 }]);
});
it('light working weights get one easy set; no weight → none', () => {
  expect(warmupSets(12.5)).toEqual([{ weightKg: 5, reps: 10 }]);
  expect(warmupSets(null)).toEqual([]);
  expect(warmupSets(0)).toEqual([]);
});

const day = (...ids: string[]) => ids.map((id) => getExercise(id, [])!);
const fullBodyA = day('leg_press', 'bench_press', 'lat_pulldown', 'lateral_raise', 'db_curl', 'plank', 'tricep_pushdown');
const total = (r: { seconds: number }[]) => r.reduce((a, s) => a + s.seconds, 0);

it('warm-up sets for each lift whose main muscle is still cold', () => {
  expect(fullBodyA.map((_, i) => needsWarmup(fullBodyA, i))).toEqual([true, true, true, false, false, false, false]);
});

it('routine: easy cardio, then a prep move for each of today’s lifts', () => {
  const r = warmupRoutine(fullBodyA, false);
  expect(r[0].name).toMatch(/cardio/i);
  expect(r.map((s) => s.name)).toEqual(['Easy cardio', 'Bodyweight squats · for Leg Press', 'Wall or incline push-ups · for Bench Press', 'Band pull-aparts or arm swings · for Lat Pulldown']);
  expect(total(r)).toBeLessThanOrEqual(360);
});

it('routine: longer when coming back, capped, and never just cardio', () => {
  const big = day('back_squat', 'deadlift', 'bench_press', 'barbell_row', 'overhead_press');
  expect(total(warmupRoutine(big, false))).toBeLessThanOrEqual(360);
  expect(total(warmupRoutine(big, true))).toBeGreaterThan(total(warmupRoutine(big, false)));
  expect(total(warmupRoutine(big, true))).toBeLessThanOrEqual(540);
  expect(warmupRoutine(day('plank'), false).length).toBeGreaterThanOrEqual(2);
});

it('comeback: needed after 14+ days off; week 1 then 2 then over', () => {
  expect(needsComeback([], NOW)).toBe(false); // brand new: onboarding asks instead
  expect(needsComeback([sessionWith([['bench_press', 60, 5]], NOW - 10 * DAY)], NOW)).toBe(false);
  expect(needsComeback([sessionWith([['bench_press', 60, 5]], NOW - 15 * DAY)], NOW)).toBe(true);
  const c = { startedAt: NOW };
  expect(comebackWeek(c, NOW + 2 * DAY)).toBe(1);
  expect(comebackWeek(c, NOW + 8 * DAY)).toBe(2);
  expect(comebackWeek(c, NOW + 15 * DAY)).toBeNull();
  expect(comebackWeek(undefined, NOW)).toBeNull();
  expect(COMEBACK[1]).toEqual({ load: 0.6, setDelta: -1 });
  expect(COMEBACK[2]).toEqual({ load: 0.8, setDelta: 0 });
});

describe('comeback in the store', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createAppStore } = require('@/state/store') as typeof import('@/state/store');
  const mem = () => { const d = new Map<string, string>(); return { getItem: (k: string) => d.get(k) ?? null, setItem: (k: string, v: string) => void d.set(k, v), removeItem: (k: string) => void d.delete(k) }; };
  const profile = { name: 'J', dob: '1999-01-01', sex: 'male' as const, heightCm: 180, weightKg: 80, experience: 'beginner' as const, injuries: [], build: 'muscle' as const, measuringEnabled: false };

  it('starts automatically after 14 days off: lighter weights, one set fewer, no progression', () => {
    const s = createAppStore(mem());
    s.getState().completeOnboarding(profile);
    s.getState().generateRoutineFor('home');
    s.getState().startPlannedSession('home', 'medium', NOW - 20 * DAY);
    const normal = s.getState().active!.exercises[0];
    s.getState().dispatchSession({ type: 'discard' } as never);
    s.setState({ active: null, sessions: [sessionWith([['bench_press', 60, 5]], NOW - 20 * DAY)], targets: { [normal.exerciseId]: { weightKg: 50, reps: 10, failStreak: 0 } } });
    s.getState().startPlannedSession('home', 'medium', NOW);
    const st = s.getState();
    expect(st.training.comeback).toEqual({ startedAt: NOW });
    expect(st.active!.plan!.comeback).toBe(1);
    const first = st.active!.exercises.find((l) => l.exerciseId === normal.exerciseId)!;
    expect(first.sets.length).toBe(Math.max(2, normal.sets.length - 1));
    if (first.sets[0].weightKg !== null) expect(first.sets[0].weightKg).toBe(30);
    const targetsBefore = st.targets;
    s.getState().finishSession(NOW + 3_600_000);
    expect(s.getState().targets).toBe(targetsBefore);
  });

  it('can be started by hand (setup "haven’t trained in a while") and stopped', () => {
    const s = createAppStore(mem());
    s.getState().completeOnboarding(profile);
    s.getState().setComeback(true, NOW);
    expect(s.getState().training.comeback).toEqual({ startedAt: NOW });
    s.getState().setComeback(false, NOW);
    expect(s.getState().training.comeback).toBeUndefined();
  });
});
