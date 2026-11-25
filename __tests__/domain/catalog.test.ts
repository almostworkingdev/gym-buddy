import { EQUIPMENT, EXERCISES, HOME_GYM, availableExercises } from '@/domain/catalog';
import type { Muscle } from '@/domain/types';

describe('catalog integrity', () => {
  it('has at least 45 exercises', () => expect(EXERCISES.length).toBeGreaterThanOrEqual(45));
  it('has unique ids', () => expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length));
  it('references only known equipment', () => {
    for (const e of EXERCISES) for (const q of e.equipment) expect(EQUIPMENT[q]).toBeDefined();
  });
  it('references only known alternatives', () => {
    const ids = new Set(EXERCISES.map((e) => e.id));
    for (const e of EXERCISES) for (const a of e.alternatives) expect(ids.has(a)).toBe(true);
  });
  it('gives every exercise at least two how-to lines', () => {
    for (const e of EXERCISES) expect(e.howTo.length).toBeGreaterThanOrEqual(2);
  });
  it('gives every equipment item how-to lines', () => {
    for (const q of Object.values(EQUIPMENT)) expect(q.howTo.length).toBeGreaterThanOrEqual(2);
  });
  it('has a no-equipment exercise for every muscle except cardio', () => {
    const muscles: Muscle[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'];
    for (const m of muscles) {
      expect(EXERCISES.some((e) => e.equipment.length === 0 && e.muscles.includes(m))).toBe(true);
    }
  });
});

describe('availableExercises', () => {
  it('at home only offers no-equipment exercises', () => {
    const list = availableExercises(HOME_GYM, [], []);
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((e) => e.equipment.length === 0)).toBe(true);
  });
  it('excludes exercises that aggravate an injury', () => {
    const full = { ...HOME_GYM, id: 'g', isHome: false, equipment: Object.keys(EQUIPMENT) as any };
    const list = availableExercises(full, ['knee'], []);
    expect(list.some((e) => e.avoidWith.includes('knee'))).toBe(false);
    expect(list.length).toBeGreaterThan(0);
  });
  it('always includes custom exercises', () => {
    const custom = { id: 'c1', name: 'My move', kind: 'strength' as const, muscles: [], equipment: ['leg_press' as const],
      avoidWith: [], alternatives: [], howTo: [], custom: true };
    expect(availableExercises(HOME_GYM, [], [custom]).some((e) => e.id === 'c1')).toBe(true);
  });
});
