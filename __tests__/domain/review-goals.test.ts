import { challengeDone } from '@/domain/challenges';
import { dayBurn } from '@/domain/burn';
import { createGoal, goalProgress } from '@/domain/goals';
import { emptyAppData, type Goal, type Profile } from '@/domain/types';
import { createAppStore } from '@/state/store';
import type { StateStorage } from 'zustand/middleware';
import { sessionWith } from '../../test-utils/session';

const NOW = new Date(2026, 10, 30, 12).getTime();
const man: Profile = { name: 'J', dob: '1999-06-15', sex: 'male', heightCm: 180, weightKg: 80, experience: 'beginner', injuries: [], build: 'strength', measuringEnabled: true };
const mem = (): StateStorage => { const d = new Map<string, string>(); return { getItem: (k) => d.get(k) ?? null, setItem: (k, v) => void d.set(k, v), removeItem: (k) => void d.delete(k) }; };

it('#1 already past the target: met = 100 %, getting worse never raises progress', () => {
  const g: Goal = { ...createGoal(man, [], [], NOW), parts: [{ key: 'bench', start: 1.46, target: 1.0, lowerIsBetter: false }] };
  expect(goalProgress(g, { bench: 1.46 }).pct).toBe(100);
  expect(goalProgress(g, { bench: 0.9 }).pct).toBe(90);
  const cut: Goal = { ...g, build: 'cut', parts: [{ key: 'bodyFat', start: 10.3, target: 15, lowerIsBetter: true }] };
  expect(goalProgress(cut, { bodyFat: 11.3 }).pct).toBe(100);
  expect(goalProgress(cut, { bodyFat: 16 }).pct).toBe(0);
});

it('#2 week roll-over credits last week’s challenges first', () => {
  const s = createAppStore(mem());
  s.getState().completeOnboarding(man);
  s.getState().refreshGoals(NOW);
  s.setState({ challenges: { ...s.getState().challenges, ids: ['workouts3', 'protein7', 'kcal5'] } });
  s.setState({ sessions: [0, 2, 6].map((d) => sessionWith([['bench_press', 60, 5]], new Date(2026, 10, 30 + d, d === 6 ? 22 : 9).getTime())) });
  const r = s.getState().refreshGoals(new Date(2026, 11, 7, 9).getTime()); // Monday
  expect(r.completed).toEqual(['workouts3']);
  expect(s.getState().challenges.total).toBe(1);
  expect(s.getState().challenges.week).toBe('2026-12-07');
});

it('#3 step days from Health Connect’s daily totals are all recorded', () => {
  const s = createAppStore(mem());
  s.getState().completeOnboarding(man);
  s.getState().refreshGoals(NOW, { activeKcal: 0, stepDays: ['2026-11-28', '2026-11-29', '2026-11-30'] });
  expect(s.getState().challenges.stepDays).toEqual(['2026-11-28', '2026-11-29', '2026-11-30']);
});

it('#4 calories challenge counts days judged against the shown target (Health Connect)', () => {
  const data = { ...emptyAppData, profile: man, challenges: { ...emptyAppData.challenges, kcalDays: ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'] } };
  expect(challengeDone('kcal5', data, '2026-11-30', [])).toBe(true);
});

it('#4 refresh records today as within 10 % using base + Health Connect burn', () => {
  const s = createAppStore(mem());
  s.getState().completeOnboarding({ ...man, build: 'general' });
  const base = 2155; // 10×80 + 6.25×180 − 5×27 + 5 = 1795 × 1.2 = 2154 → 2155
  s.getState().logFood({ name: 'Day', protein: 100, kcal: base + 500 }, undefined, NOW);
  s.getState().refreshGoals(NOW, { activeKcal: 500, stepDays: [] });
  expect(s.getState().challenges.kcalDays).toContain('2026-11-30');
});

it('#5 Health Connect never lowers burn below the logged workout', () => {
  const at = new Date(2026, 10, 30, 18).getTime();
  const s = [sessionWith([['bench_press', 60, 8]], at, 60, 'medium')];
  expect(dayBurn(s, new Date(at), 80, [], { activeKcal: 120 })).toEqual({ kcal: 400, source: 'workouts' });
  expect(dayBurn(s, new Date(at), 80, [], { activeKcal: 650 })).toEqual({ kcal: 650, source: 'health' });
});
