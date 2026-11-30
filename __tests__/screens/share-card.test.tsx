/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => mockParams }));
jest.mock('@/services/shareImage', () => ({ shareImage: jest.fn(async () => true) }));

import { shareImage } from '@/services/shareImage';
import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { ShareScreen } from '@/features/goals/ShareScreen';

const profile = { name: 'J', dob: '1999-01-01', sex: 'male' as const, heightCm: 180, weightKg: 80, experience: 'beginner' as const, injuries: [], build: 'cut' as const, measuringEnabled: true };
beforeEach(() => {
  useAppStore.getState().replaceAll({ ...emptyAppData });
  useAppStore.getState().completeOnboarding(profile);
  useAppStore.getState().refreshGoals(Date.now());
});

it('milestone card: headline and stats; body weight hidden until switched on; Share shares the image', async () => {
  mockParams = { kind: 'milestone', value: '50' };
  await renderScreen(<ShareScreen />);
  expect(screen.getByText(/Halfway to my goal/)).toBeTruthy();
  expect(screen.getByText('Gym Buddy')).toBeTruthy();
  expect(screen.queryByText(/80 kg/)).toBeNull();
  await fireEvent.press(screen.getByLabelText('Show body weight'));
  expect(screen.getByText(/80 kg/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Share' }));
  expect(shareImage).toHaveBeenCalled();
});

it('challenge card names the challenge', async () => {
  mockParams = { kind: 'challenge', value: 'workouts3' };
  await renderScreen(<ShareScreen />);
  expect(screen.getByText('Challenge done: 3 workouts this week')).toBeTruthy();
});
