import { parseBackup, serializeBackup } from '@/domain/backup';
import { withDefaults } from '@/domain/migrate';
import { checkInDue, lowEnergy, navyBodyFat, strengthSeries, weekStreak, weightChange, weightSeries } from '@/domain/progress';
import { emptyAppData, type BodyLog, type Session } from '@/domain/types';

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 25, 12).getTime(); // Wed
const log = (daysAgo: number, p: Partial<BodyLog>): BodyLog => ({ id: String(daysAgo), at: NOW - daysAgo * DAY, ...p });
const done = (at: number, sets: [number, number][] = [[60, 10]], exerciseId = 'bench_press'): Session => ({
  id: String(at), gymId: 'g', openedAt: at, firstSetAt: at, finishedAt: at, pauses: [],
  exercises: [{ id: 'l', exerciseId, sets: sets.map(([w, r], i) => ({ id: String(i), weightKg: w, reps: r, durationSec: null, distanceKm: null, level: null, done: true })) }],
});

describe('navyBodyFat', () => {
  it('male', () => expect(navyBodyFat('male', 178, { waist: 90, neck: 38 })).toBeCloseTo(20.2, 0));
  it('female needs hips', () => {
    expect(navyBodyFat('female', 165, { waist: 75, neck: 32 })).toBeNull();
    expect(navyBodyFat('female', 165, { waist: 75, neck: 32, hips: 98 })).toBeGreaterThan(20);
  });
  it('null when missing or impossible', () => {
    expect(navyBodyFat('male', 178, { neck: 38 })).toBeNull();
    expect(navyBodyFat('male', 178, { waist: 38, neck: 38 })).toBeNull();
  });
});

describe('weight', () => {
  const logs = [log(0, { weightKg: 84 }), log(3, { checkIn: { skipped: true } }), log(10, { weightKg: 85 })];
  it('change over 7 days', () => expect(weightChange(logs, 7, NOW)).toBe(-1));
  it('null with one entry', () => expect(weightChange([log(0, { weightKg: 84 })], 7, NOW)).toBeNull());
  it('series oldest first, weights only', () => expect(weightSeries(logs).map((p) => p.v)).toEqual([85, 84]));
});

describe('weekStreak', () => {
  const weekAgo = (w: number, n: number) => Array.from({ length: n }, (_, i) => done(NOW - w * 7 * DAY - i * DAY));
  it('counts full weeks back plus this week if met', () => {
    const sessions = [...weekAgo(0, 2), ...weekAgo(1, 2), ...weekAgo(2, 2), ...weekAgo(3, 2)];
    expect(weekStreak(sessions, 2, NOW)).toBe(4);
  });
  it('a short week breaks it', () => {
    expect(weekStreak([...weekAgo(1, 2), ...weekAgo(2, 1), ...weekAgo(3, 2)], 2, NOW)).toBe(1);
  });
});

describe('check-ins', () => {
  it('not due before any workout', () => expect(checkInDue([], [], 7, NOW)).toBe(false));
  it('due after a workout with no check-in', () => expect(checkInDue([], [done(NOW - DAY)], 7, NOW)).toBe(true));
  it('not due 3 days after a check-in', () =>
    expect(checkInDue([log(3, { checkIn: { feel: 'right', energy: 3, sleep: 3 } })], [done(NOW - DAY)], 7, NOW)).toBe(false));
  it('a skip counts as done', () => expect(checkInDue([log(3, { checkIn: { skipped: true } })], [done(NOW - DAY)], 7, NOW)).toBe(false));
  it('due again after the period', () => expect(checkInDue([log(14, { checkIn: { skipped: true } })], [done(NOW - DAY)], 14, NOW)).toBe(true));
  it('low energy from the latest check-in', () => {
    expect(lowEnergy([log(1, { checkIn: { feel: 'hard', energy: 2, sleep: 4 } })])).toBe(true);
    expect(lowEnergy([log(1, { checkIn: { skipped: true } }), log(8, { checkIn: { feel: 'hard', energy: 1, sleep: 1 } })])).toBe(false);
  });
});

it('strength series is best e1RM per session, oldest first', () => {
  const s = strengthSeries([done(NOW, [[70, 5]]), done(NOW - DAY, [[60, 10], [65, 3]])], 'bench_press');
  expect(s.map((p) => Math.round(p.v))).toEqual([80, 82]);
});

it('older data and backups gain the new defaults', () => {
  const { bodyLogs: _b, ...old } = emptyAppData;
  const d = withDefaults({ ...old, settings: { units: 'metric', theme: 'dark' } as never });
  expect(d.bodyLogs).toEqual([]);
  expect(d.settings.checkInDays).toBe(7);
  const full = { ...emptyAppData, bodyLogs: [log(0, { weightKg: 84, cm: { waist: 90 }, photo: 'file:///x.jpg', checkIn: { feel: 'easy' as const, energy: 4, sleep: 3 } })] };
  expect(parseBackup(serializeBackup(full, new Date()))).toEqual({ ok: true, data: full });
});

it('check-in is due by calendar day, not exact hours', () => {
  const mon9pm = new Date(2026, 10, 23, 21).getTime();
  const nextMon8am = new Date(2026, 10, 30, 8).getTime();
  expect(checkInDue([{ id: 'c', at: mon9pm, checkIn: { skipped: true } }], [done(mon9pm)], 7, nextMon8am)).toBe(true);
  expect(checkInDue([{ id: 'c', at: mon9pm, checkIn: { skipped: true } }], [done(mon9pm)], 7, nextMon8am - 86_400_000)).toBe(false);
});
