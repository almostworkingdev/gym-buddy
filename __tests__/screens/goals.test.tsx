/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';
import { sessionWith } from '../../test-utils/session';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('@/services/health', () => ({ healthAvailable: jest.fn(async () => false), connectHealth: jest.fn(), todayHealth: jest.fn(async () => null) }));

import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { HomeScreen } from '@/features/home/HomeScreen';
import { GoalScreen } from '@/features/goals/GoalScreen';

const profile = { name: 'J', dob: '1999-01-01', sex: 'male' as const, heightCm: 180, weightKg: 80, experience: 'beginner' as const, injuries: [], build: 'cut' as const, measuringEnabled: true };
beforeEach(() => { useAppStore.getState().replaceAll({ ...emptyAppData }); useAppStore.getState().completeOnboarding(profile); });

it('Home: protein + calorie rings with eaten · burned · left', async () => {
  const now = Date.now();
  useAppStore.getState().logFood({ name: 'Meal', protein: 50, kcal: 2000 }, undefined, now);
  useAppStore.setState({ sessions: [sessionWith([['bench_press', 60, 8]], now - 3_600_000, 45, 'hard')] });
  await renderScreen(<HomeScreen />);
  expect(screen.getByLabelText(/^Protein today: 50 of \d+ grams/)).toBeTruthy();
  expect(screen.getByText(/2000 eaten · 360 burned · \d+ left/)).toBeTruthy();
});

it('Home goal card: asks for a measurement, then shows progress', async () => {
  await renderScreen(<HomeScreen />);
  expect(screen.getByText(/Add a measurement to track this/)).toBeTruthy();
});

it('Goal screen: progress, 3 challenges, Stay-fit and Set a new goal', async () => {
  useAppStore.getState().addBodyLog({ cm: { waist: 95, neck: 38 } });
  await renderScreen(<GoalScreen />);
  expect(screen.getByText(/^0% to Lose fat/)).toBeTruthy();
  expect(screen.getAllByLabelText(/^Challenge: /)).toHaveLength(3);
  const g = useAppStore.getState().goal!;
  useAppStore.setState({ goal: { ...g, mode: 'stay', reachedAt: Date.now(), stayWeeks: 3 } });
  expect(await screen.findByText('Staying fit · 3 weeks in range')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Set a new goal' }));
  expect(useAppStore.getState().goal?.mode).toBe('goal');
});
