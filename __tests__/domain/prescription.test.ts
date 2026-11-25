import { EXERCISES, FULL_GYM_EQUIPMENT, HOME_GYM } from '@/domain/catalog';
import { buildUpFactor, estimateMinutes, prescribeSession, roundLoad } from '@/domain/prescription';
import type { Gym, Profile, RoutineDay, Training } from '@/domain/types';

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
const fullGym: Gym = { id: 'g', name: 'Zone', equipment: FULL_GYM_EQUIPMENT, isHome: false };
const profile: Profile = { name: 'J', dob: '1999-01-01', sex: 'male', heightCm: 178, weightKg: 84, experience: 'intermediate', injuries: [], build: 'muscle', measuringEnabled: false };
const training: Training = { targetMinutes: 60, recent: [] };
const day: RoutineDay = { id: 'd', name: 'Upper A', finisherMin: 0, slots: [{ slot: 'h_push', exerciseId: 'bench_press' }, { slot: 'h_pull', exerciseId: 'seated_cable_row' }] };
const run = (over: Partial<Parameters<typeof prescribeSession>[0]> = {}) =>
  prescribeSession({ day, gym: fullGym, profile, intensity: 'medium', targets: { bench_press: { weightKg: 60, reps: 10, failStreak: 0 } }, training, custom: [], ...over });

it('rounds loads to 2.5 kg', () => { expect(roundLoad(51)).toBe(50); expect(roundLoad(54)).toBe(55); expect(roundLoad(-3)).toBe(0); });
it('ramps build-up from 0.75 to 1.05', () => {
  expect([0, 1, 2, 3].map((i) => buildUpFactor(i, 4))).toEqual([0.75, 0.85, 0.95, 1.05]);
  expect(buildUpFactor(0, 1)).toBe(1.05);
});

it('medium prefills the working target', () => {
  const bench = run().exercises[0];
  expect(bench.exerciseId).toBe('bench_press');
  expect(bench.sets.map((s) => [s.weightKg, s.reps, s.done])).toEqual([[60, 10, false], [60, 10, false], [60, 10, false]]);
  expect(bench.sets[0].target).toEqual({ weightKg: 60, reps: 10 });
});
it('easy: fewer sets, 85% load, low reps', () => {
  expect(run({ intensity: 'easy' }).exercises[0].sets.map((s) => [s.weightKg, s.reps])).toEqual([[50, 8], [50, 8]]);
});
it('build-up ramps the load over an extra set', () => {
  const t = { bench_press: { weightKg: 100, reps: 10, failStreak: 0 } };
  expect(run({ intensity: 'buildup', targets: t }).exercises[0].sets.map((s) => s.weightKg)).toEqual([75, 85, 95, 105]);
});
it('hard adds a set at full load', () => {
  expect(run({ intensity: 'hard' }).exercises[0].sets.map((s) => s.weightKg)).toEqual([60, 60, 60, 60]);
});
it('no target → no weight, target reps, no NaN', () => {
  const row = run({ targets: {} }).exercises[1];
  expect(row.sets.every((s) => s.weightKg === null && s.reps === 10)).toBe(true);
  expect(JSON.stringify(run({ targets: {} }))).not.toContain('NaN');
});
it('counts planned sets', () => expect(run().plannedSets).toBe(6));

it('swaps an exercise the gym can’t support, leaving the routine unchanged', () => {
  const noRack: Gym = { ...fullGym, equipment: FULL_GYM_EQUIPMENT.filter((q) => q !== 'barbell_rack') };
  const legDay: RoutineDay = { id: 'l', name: 'Lower', finisherMin: 0, slots: [{ slot: 'squat', exerciseId: 'back_squat' }] };
  const before = JSON.stringify(legDay);
  const r = run({ day: legDay, gym: noRack });
  expect(r.exercises[0].exerciseId).toBe('leg_press');
  expect(r.swaps).toEqual([{ from: 'back_squat', to: 'leg_press' }]);
  expect(JSON.stringify(legDay)).toBe(before);
});
it('swaps exercises that load an injured area', () => {
  const legDay: RoutineDay = { id: 'l', name: 'Lower', finisherMin: 0, slots: [{ slot: 'hinge', exerciseId: 'deadlift' }, { slot: 'calves', exerciseId: 'calf_raise_db' }] };
  const r = run({ day: legDay, profile: { ...profile, injuries: ['lower_back'] } });
  for (const l of r.exercises) expect(byId.get(l.exerciseId)!.avoidWith).not.toContain('lower_back');
});
it('fits the session into the target minutes', () => {
  const big: RoutineDay = { id: 'b', name: 'Big', finisherMin: 0, slots: ['h_push', 'h_pull', 'v_push', 'v_pull', 'side_delt', 'biceps', 'triceps'].map((slot) => ({ slot, exerciseId: '' })) };
  const r = run({ day: big, training: { targetMinutes: 30, recent: [] } });
  expect(r.exercises.length).toBeGreaterThanOrEqual(2);
  expect(estimateMinutes(r.exercises, 90)).toBeLessThanOrEqual(30 + 3 * (45 + 90) / 60 + 2);
  expect(run({ day: big }).exercises.length).toBeGreaterThan(r.exercises.length);
});
it('adds the cardio finisher', () => {
  const r = run({ day: { ...day, finisherMin: 15 }, profile: { ...profile, build: 'cut' } });
  const last = r.exercises[r.exercises.length - 1];
  expect(byId.get(last.exerciseId)!.kind).toBe('cardio');
  expect(last.sets[0].durationSec).toBe(900);
});
it('works at home', () => {
  const r = run({ gym: HOME_GYM });
  for (const l of r.exercises) expect(byId.get(l.exerciseId)!.equipment).toEqual([]);
});
