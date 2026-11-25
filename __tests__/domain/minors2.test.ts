import { parseBackup } from '@/domain/backup';
import { FULL_GYM_EQUIPMENT, HOME_GYM } from '@/domain/catalog';
import { intensityFactor, prescribeSession } from '@/domain/prescription';
import { defaultSchedule } from '@/domain/schedule';
import { createSession, reduceSession } from '@/domain/session';
import { emptyAppData, type Profile } from '@/domain/types';
import { currentPosition } from '@/services/location';

const profile: Profile = { name: 'J', dob: '1999-01-01', sex: 'male', heightCm: 178, weightKg: 84, experience: 'intermediate', injuries: [], build: 'muscle', measuringEnabled: false };

it('1: intensityFactor matches the prescription rules', () => {
  expect(intensityFactor('easy', 0, 2)).toBe(0.85);
  expect(intensityFactor('medium', 1, 3)).toBe(1);
  expect(intensityFactor('buildup', 3, 4)).toBe(1.05);
});
it('1: replaceExercise can set a weight per moved set', () => {
  let s = reduceSession(createSession('g', 0), { type: 'addExercise', exerciseId: 'bench_press' });
  s = reduceSession(s, { type: 'addSet', logId: s.exercises[0].id });
  s = reduceSession(s, { type: 'replaceExercise', logId: s.exercises[0].id, exerciseId: 'db_bench_press', weightKg: 20, weights: [15, 20] });
  expect(s.exercises[0].sets.map((x) => x.weightKg)).toEqual([15, 20]);
});
it('2: routine extras the gym can’t do are reported, not silently dropped', () => {
  const r = prescribeSession({
    day: { id: 'd', name: 'A', finisherMin: 0, slots: [{ slot: 'h_push', exerciseId: 'push_up' }, { slot: 'extra', exerciseId: 'leg_press' }, { slot: 'core', exerciseId: 'dead_bug' }] },
    gym: HOME_GYM, profile, intensity: 'medium', targets: {}, training: { targetMinutes: 60, recent: [] }, custom: [],
  });
  expect(r.skipped).toEqual(['leg_press']);
});
it('4: a slow permission answer doesn’t eat the location timeout', async () => {
  jest.useFakeTimers();
  const p = currentPosition({
    requestPermission: () => new Promise((r) => setTimeout(() => r(true), 10_000)),
    getPosition: async () => ({ lat: 1, lng: 2 }),
  }, 8000);
  await jest.advanceTimersByTimeAsync(10_001);
  await expect(p).resolves.toEqual({ lat: 1, lng: 2 });
  jest.useRealTimers();
});
it('9: a schedule must have 7 days', () => {
  const data = { ...emptyAppData, schedule: { ...defaultSchedule(), days: defaultSchedule().days.slice(0, 3) } };
  expect(parseBackup(JSON.stringify({ kind: 'gym-buddy-backup', version: 1, exportedAt: '', data }))).toEqual({ ok: false, reason: 'invalid' });
});
it('full gym prescription reports nothing skipped', () => {
  const r = prescribeSession({ day: { id: 'd', name: 'A', finisherMin: 0, slots: [{ slot: 'extra', exerciseId: 'leg_press' }] },
    gym: { id: 'g', name: 'Z', equipment: FULL_GYM_EQUIPMENT, isHome: false }, profile, intensity: 'medium', targets: {}, training: { targetMinutes: 60, recent: [] }, custom: [] });
  expect(r.skipped).toEqual([]);
});
