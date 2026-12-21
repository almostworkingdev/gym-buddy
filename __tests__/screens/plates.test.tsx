/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('@/services/restTimer', () => ({ setRestAlert: jest.fn(), startRest: jest.fn(), cancelRest: jest.fn(), installNotificationHandler: jest.fn(), ensureNotificationPermission: jest.fn() }));

import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { ActiveWorkout } from '@/features/workout/ActiveWorkout';

beforeEach(() => {
  const s = useAppStore.getState();
  s.replaceAll({ ...emptyAppData });
  s.startSession('g');
  s.dispatchSession({ type: 'addExercise', exerciseId: 'bench_press', now: 1 });
  s.dispatchSession({ type: 'addExercise', exerciseId: 'push_up', now: 1 });
  s.dispatchSession({ type: 'startFirstSet', now: Date.now() });
  const a = useAppStore.getState().active!;
  useAppStore.setState({ active: { ...a, exercises: a.exercises.map((l) => (l.exerciseId === 'bench_press' ? { ...l, sets: l.sets.map((x) => ({ ...x, weightKg: 100 })) } : l)) } });
});

it('barbell lifts show the plates for the next set; bodyweight moves have no Plates button', async () => {
  await renderScreen(<ActiveWorkout />);
  await fireEvent.press(screen.getByRole('button', { name: 'More for Bench Press' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Plates for Bench Press' }));
  expect(screen.getByText('Each side: 25 + 15 · bar 20 kg')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Open Push-up' }));
  await fireEvent.press(screen.getByRole('button', { name: 'More for Push-up' }));
  expect(screen.getByRole('button', { name: 'How to do Push-up' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Plates for Push-up' })).toBeNull();
});
