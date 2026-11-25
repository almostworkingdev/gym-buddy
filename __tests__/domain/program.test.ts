import { EXERCISES, FULL_GYM_EQUIPMENT, HOME_GYM } from '@/domain/catalog';
import { BUILD_PARAMS, SLOTS, SPLITS, daysPerWeek, generateRoutine, resolveSlot, setsFor } from '@/domain/program';
import type { Gym, Profile } from '@/domain/types';

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
const fullGym: Gym = { id: 'g', name: 'Zone', equipment: FULL_GYM_EQUIPMENT, isHome: false };
const profile: Profile = { name: 'J', dob: '1999-01-01', sex: 'male', heightCm: 178, weightKg: 84, experience: 'beginner', injuries: [], build: 'muscle', measuringEnabled: false };

describe('rules', () => {
  it('uses the table values', () => {
    expect(BUILD_PARAMS.strength.restSec).toBe(180);
    expect(BUILD_PARAMS.cut).toMatchObject({ repLow: 12, repHigh: 15, repTarget: 12, restSec: 45, finisherMin: 15 });
  });
  it('adjusts sets for experience', () => {
    expect(setsFor('muscle', 'beginner')).toBe(2);
    expect(setsFor('strength', 'advanced')).toBe(5);
    expect(setsFor('general', 'intermediate')).toBe(3);
  });
  it('picks days per week', () => {
    expect(daysPerWeek('cut', 'beginner')).toBe(3);
    expect(daysPerWeek('general', 'intermediate')).toBe(3);
    expect(daysPerWeek('muscle', 'intermediate')).toBe(4);
    expect(daysPerWeek('muscle', 'advanced')).toBe(5);
    expect(daysPerWeek('general', 'advanced')).toBe(4);
  });
});

describe('slots', () => {
  it('only reference catalog exercises', () => {
    for (const s of Object.values(SLOTS)) for (const id of s.candidates) expect(byId.has(id)).toBe(true);
  });
  it('always end with a no-equipment option', () => {
    for (const s of Object.values(SLOTS)) expect(byId.get(s.candidates[s.candidates.length - 1])!.equipment).toEqual([]);
  });
  it('splits only use known slots', () => {
    for (const days of Object.values(SPLITS)) for (const d of days) for (const s of d.slots) expect(SLOTS[s]).toBeDefined();
  });
  it('resolveSlot keeps the preferred exercise when available, else falls back', () => {
    expect(resolveSlot('squat', 'goblet_squat', fullGym, [], [])).toBe('goblet_squat');
    expect(resolveSlot('squat', 'back_squat', HOME_GYM, [], [])).toBe('bodyweight_squat');
  });
  it('resolveSlot skips excluded ids', () => {
    expect(resolveSlot('squat', null, fullGym, [], [], new Set(['back_squat']))).toBe('leg_press');
  });
});

describe('generateRoutine', () => {
  it('builds a 3-day full-body routine for a beginner', () => {
    const r = generateRoutine(profile, fullGym, []);
    expect(r.days.map((d) => d.name)).toEqual(['Full body A', 'Full body B', 'Full body C']);
    expect(r.basis).toEqual({ build: 'muscle', experience: 'beginner', daysPerWeek: 3, gymId: 'g' });
    for (const d of r.days) {
      expect(d.slots.length).toBeGreaterThanOrEqual(6);
      expect(new Set(d.slots.map((s) => s.exerciseId)).size).toBe(d.slots.length);
      for (const s of d.slots) expect(byId.has(s.exerciseId)).toBe(true);
    }
  });
  it('uses only no-equipment exercises at home', () => {
    const r = generateRoutine(profile, HOME_GYM, []);
    for (const d of r.days) for (const s of d.slots) expect(byId.get(s.exerciseId)!.equipment).toEqual([]);
  });
  it('avoids injured areas', () => {
    const r = generateRoutine({ ...profile, injuries: ['knee'] }, fullGym, []);
    for (const d of r.days) for (const s of d.slots) expect(byId.get(s.exerciseId)!.avoidWith).not.toContain('knee');
  });
  it('adds the cardio finisher for cut', () => {
    expect(generateRoutine({ ...profile, build: 'cut' }, fullGym, []).days[0].finisherMin).toBe(15);
  });
  it('uses upper/lower for 4 days', () => {
    const r = generateRoutine({ ...profile, experience: 'intermediate' }, fullGym, []);
    expect(r.days.map((d) => d.name)).toEqual(['Upper A', 'Lower A', 'Upper B', 'Lower B']);
  });
});
