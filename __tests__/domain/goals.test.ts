import { advanceGoal, createGoal, currentValues, goalProgress, stayStatus } from '@/domain/goals';
import type { Profile } from '@/domain/types';
import { sessionWith } from '../../test-utils/session';

const NOW = Date.UTC(2026, 10, 30);
const man: Profile = { name: 'J', dob: '1999-01-01', sex: 'male', heightCm: 180, weightKg: 80, experience: 'beginner', injuries: [], build: 'cut', measuringEnabled: true };
const bf = (v: number) => ({ bodyFat: v });

it('cut from 30%: staged targets, then stay fit at the healthy target', () => {
  let g = createGoal(man, [], [], NOW);
  g = advanceGoal(g, bf(30), NOW).goal; // first measurement fills the start
  expect(g.parts[0]).toMatchObject({ key: 'bodyFat', start: 30, target: 25, lowerIsBetter: true });
  expect(g.stage).toBe(1);
  g = advanceGoal(g, bf(25), NOW).goal;
  expect(g).toMatchObject({ stage: 2, mode: 'goal' });
  expect(g.parts[0]).toMatchObject({ start: 25, target: 20 });
  g = advanceGoal(g, bf(15), NOW).goal;
  expect(g.mode).toBe('stay');
  expect(g.reachedAt).toBe(NOW);
  expect(g.parts[0].target).toBe(15);
});

it('cut from 20%: straight to 15%, milestones once', () => {
  let g = advanceGoal(createGoal(man, [], [], NOW), bf(20), NOW).goal;
  expect(g.parts[0].target).toBe(15);
  expect(goalProgress(g, bf(17.5)).pct).toBe(50);
  const r = advanceGoal(g, bf(17.5), NOW);
  expect(r.newMilestones).toEqual([25, 50]);
  g = r.goal;
  expect(advanceGoal(g, bf(17.5), NOW).newMilestones).toEqual([]);
});

it('muscle: FFMI +2 with a body-fat guard that does not cost progress', () => {
  const g = advanceGoal(createGoal({ ...man, build: 'muscle' }, [], [], NOW), { ffmi: 18, bodyFat: 15 }, NOW).goal;
  expect(g.parts[0]).toMatchObject({ key: 'ffmi', start: 18, target: 20 });
  expect(g.guard).toEqual({ key: 'bodyFat', max: 20 });
  const p = goalProgress(g, { ffmi: 19, bodyFat: 22 });
  expect(p).toMatchObject({ pct: 50, guardBroken: true });
});

it('strength: average of the lifts that have data', () => {
  const g = createGoal({ ...man, build: 'strength' }, [], [], NOW);
  const cur = currentValues({ ...man, build: 'strength' }, [], [sessionWith([['bench_press', 80, 1], ['back_squat', 80, 5]])], NOW);
  expect(cur).toMatchObject({ bench: 1, squat: 1.17 });
  const p = goalProgress(g, cur);
  expect(p.parts.find((x) => x.key === 'deadlift')!.pct).toBeNull();
  expect(p.parts.find((x) => x.key === 'squat')!.pct).toBe(94);
  expect(p.pct).toBe(97);
});

it('no measurements → progress unknown (null), never 0 or NaN', () => {
  const g = createGoal(man, [], [], NOW);
  expect(goalProgress(g, {}).pct).toBeNull();
  expect(advanceGoal(g, {}, NOW).newMilestones).toEqual([]);
});

it('stay fit: body fat within ±2 of what you reached', () => {
  const g = { ...advanceGoal(advanceGoal(createGoal(man, [], [], NOW), bf(16), NOW).goal, bf(15), NOW).goal };
  expect(g.mode).toBe('stay');
  expect(stayStatus(g, bf(16.5)).inRange).toBe(true);
  expect(stayStatus(g, bf(17.5)).inRange).toBe(false);
});

it('women get their own targets', () => {
  const g = advanceGoal(createGoal({ ...man, sex: 'female', build: 'lean' }, [], [], NOW), bf(26), NOW).goal;
  expect(g.parts[0].target).toBe(20);
});
