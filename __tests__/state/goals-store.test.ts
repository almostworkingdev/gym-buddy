import { createAppStore } from '@/state/store';
import { withDefaults } from '@/domain/migrate';
import type { StateStorage } from 'zustand/middleware';
import type { Profile } from '@/domain/types';
import { sessionWith } from '../../test-utils/session';

const mem = (): StateStorage => { const d = new Map<string, string>(); return { getItem: (k) => d.get(k) ?? null, setItem: (k, v) => void d.set(k, v), removeItem: (k) => void d.delete(k) }; };
const p: Profile = { name: 'J', dob: '1999-06-15', sex: 'male', heightCm: 178, weightKg: 84, experience: 'beginner', injuries: [], build: 'general', measuringEnabled: false };
const NOW = new Date(2026, 11, 2, 12).getTime();

it('old data without goal/challenges migrates', () => {
  const d = withDefaults({ version: 1, profile: p } as never);
  expect(d.goal).toBeNull();
  expect(d.challenges).toEqual({ week: '', ids: [], done: {}, total: 0, stepDays: [], kcalDays: [] });
});

it('refreshGoals creates the goal and this week’s challenges; completion counts once', () => {
  const s = createAppStore(mem());
  s.getState().completeOnboarding(p);
  s.getState().refreshGoals(NOW);
  const st = s.getState();
  expect(st.goal?.build).toBe('general');
  expect(st.challenges.week).toBe('2026-11-30');
  expect(st.challenges.ids).toHaveLength(3);
  // force a known challenge and satisfy it
  s.setState({ challenges: { ...st.challenges, ids: ['workouts3', 'protein7', 'kcal5'] } });
  s.setState({ sessions: [0, 1, 2].map((d) => sessionWith([['bench_press', 60, 5]], new Date(2026, 10, 30 + d, 9).getTime())) });
  expect(s.getState().refreshGoals(NOW).completed).toEqual(['workouts3']);
  expect(s.getState().refreshGoals(NOW).completed).toEqual([]);
  expect(s.getState().challenges.total).toBe(1);
});

it('steps ≥ 7000 marks the day; changing build resets the goal', () => {
  const s = createAppStore(mem());
  s.getState().completeOnboarding(p);
  s.getState().refreshGoals(NOW, { activeKcal: 0, stepDays: ['2026-12-02'], canSteps: true });
  expect(s.getState().challenges.stepDays).toEqual(['2026-12-02']);
  s.getState().updateProfile({ build: 'cut' });
  expect(s.getState().goal).toBeNull();
  s.getState().refreshGoals(NOW);
  expect(s.getState().goal?.build).toBe('cut');
});
