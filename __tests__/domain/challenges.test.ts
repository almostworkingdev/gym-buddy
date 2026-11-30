import { CHALLENGES, challengeDone, pickWeek, weekKey } from '@/domain/challenges';
import { emptyAppData, type AppData, type Profile } from '@/domain/types';
import { sessionWith } from '../../test-utils/session';

const p: Profile = { name: 'J', dob: '1999-06-15', sex: 'male', heightCm: 178, weightKg: 84, experience: 'beginner', injuries: [], build: 'muscle', measuringEnabled: true };
const ctx = { build: 'muscle' as const, measuring: true, health: true };

it('weekKey is the local Monday', () => {
  expect(weekKey(new Date(2026, 11, 6, 23, 59))).toBe('2026-11-30'); // Sunday night
  expect(weekKey(new Date(2026, 10, 30, 0, 1))).toBe('2026-11-30');  // Monday morning
});

it('pickWeek: 3 distinct, stable per seed+week, varies by week, respects needs', () => {
  const a = pickWeek(42, '2026-11-30', ctx);
  expect(new Set(a).size).toBe(3);
  expect(pickWeek(42, '2026-11-30', ctx)).toEqual(a);
  const weeks = ['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28'].map((w) => pickWeek(42, w, ctx).join());
  expect(new Set([a.join(), ...weeks]).size).toBeGreaterThan(1);
  for (let s = 0; s < 50; s++) {
    const ids = pickWeek(s, '2026-11-30', { build: 'cut', measuring: false, health: false });
    expect(ids).not.toContain('measure');
    expect(ids).not.toContain('steps4');
    for (const id of ids) expect(CHALLENGES[id].builds?.includes('cut') ?? true).toBe(true);
  }
});

const day = (d: number, h = 12) => new Date(2026, 10, 30 + d, h).getTime();
const withData = (patch: Partial<AppData>): AppData => ({ ...emptyAppData, profile: p, ...patch });

it('protein5: 5 days at or over the protein target this week', () => {
  const entries = [0, 1, 2, 3].map((d) => ({ id: `e${d}`, at: day(d), name: 'x', protein: 160, kcal: 0 }));
  const data = withData({ food: { entries, foods: [], recipes: [] } });
  expect(challengeDone('protein5', data, '2026-11-30', [])).toBe(false);
  const five = withData({ food: { entries: [...entries, { id: 'e4', at: day(6, 23), name: 'x', protein: 160, kcal: 0 }], foods: [], recipes: [] } });
  expect(challengeDone('protein5', five, '2026-11-30', [])).toBe(true);
});

it('workouts3, liftPr, measure, steps4', () => {
  const older = sessionWith([['bench_press', 80, 5]], day(-7));
  const thisWeek = [sessionWith([['bench_press', 85, 5]], day(0)), sessionWith([['back_squat', 100, 5]], day(2)), sessionWith([['deadlift', 120, 5]], day(4))];
  const data = withData({ sessions: [...thisWeek].reverse().concat(older), bodyLogs: [{ id: 'b', at: day(1), cm: { waist: 85, neck: 38 } }] });
  expect(challengeDone('workouts3', data, '2026-11-30', [])).toBe(true);
  expect(challengeDone('workouts4', data, '2026-11-30', [])).toBe(false);
  expect(challengeDone('liftPr', data, '2026-11-30', [])).toBe(true);
  expect(challengeDone('measure', data, '2026-11-30', [])).toBe(true);
  expect(challengeDone('steps4', data, '2026-11-30', ['2026-11-30', '2026-12-01', '2026-12-02'])).toBe(false);
  expect(challengeDone('steps4', data, '2026-11-30', ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-11-23'])).toBe(true);
});
