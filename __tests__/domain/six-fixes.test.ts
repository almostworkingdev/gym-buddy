import { goalProgress, createGoal } from '@/domain/goals';
import { foodTargets } from '@/domain/nutrition';
import { createAppStore } from '@/state/store';
import type { StateStorage } from 'zustand/middleware';
import type { Goal, Profile } from '@/domain/types';
import { sessionWith } from '../../test-utils/session';

const mem = (): StateStorage => { const d = new Map<string, string>(); return { getItem: (k) => d.get(k) ?? null, setItem: (k, v) => void d.set(k, v), removeItem: (k) => void d.delete(k) }; };
const man: Profile = { name: 'J', dob: '1999-06-15', sex: 'male', heightCm: 178, weightKg: 84, experience: 'beginner', injuries: [], build: 'cut', measuringEnabled: true };
const NOW = new Date(2026, 11, 2, 12).getTime();

it('#1 the day you reach your goal is week 0 of staying fit, not week 1', () => {
  const s = createAppStore(mem());
  s.getState().completeOnboarding(man);
  s.getState().addBodyLog({ at: NOW - 86_400_000, cm: { waist: 90, neck: 38 } });
  s.getState().refreshGoals(NOW - 86_400_000);
  s.getState().addBodyLog({ at: NOW, cm: { waist: 76, neck: 40 } }); // well under the target
  s.getState().refreshGoals(NOW);
  expect(s.getState().goal?.mode).toBe('stay');
  expect(s.getState().goal?.stayWeeks).toBe(0);
});

it('#2 General fitness cannot reach 100% while the waist is unknown', () => {
  const g: Goal = { ...createGoal({ ...man, build: 'general' }, [], [], NOW) };
  expect(goalProgress(g, { weeks: 12 }).pct).toBe(99);
});

it('#6 your own calorie number is the base: burned calories are still added', () => {
  expect(foodTargets(man, 450, { kcal: 2500 }, new Date(NOW)).kcal).toBe(2950);
});

it('#5 no steps challenge unless Health Connect actually answered', () => {
  for (let i = 0; i < 30; i++) {
    const s = createAppStore(mem());
    s.getState().completeOnboarding(man);
    s.getState().setHealthConnect(true); // switched on, but access was removed: no health data comes in
    s.setState({ facts: { seed: i, seen: [] }, sessions: [sessionWith([['bench_press', 60, 5]], NOW - 9e8)] });
    s.getState().refreshGoals(NOW);
    expect(s.getState().challenges.ids).not.toContain('steps4');
  }
});
