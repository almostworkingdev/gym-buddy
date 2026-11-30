/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));

import { router } from 'expo-router';
import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { WarmupScreen } from '@/features/workout/WarmupScreen';
import { WarmupSets } from '@/features/workout/WarmupSets';
import { Onboarding } from '@/features/onboarding/Onboarding';

beforeEach(() => { jest.clearAllMocks(); useAppStore.getState().replaceAll({ ...emptyAppData }); });

it('warm-up screen walks through the moves for today’s muscles', async () => {
  useAppStore.getState().startSession('home');
  useAppStore.getState().dispatchSession({ type: 'addExercise', exerciseId: 'push_up', now: 1 });
  await renderScreen(<WarmupScreen />);
  expect(screen.getByText('Easy cardio')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('Arm circles', { exact: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Skip warm-up' }));
  expect(router.back).toHaveBeenCalled();
});

it('warm-up sets ramp to the working weight and tick off', async () => {
  await renderScreen(<WarmupSets workingKg={100} units="metric" />);
  expect(screen.getByLabelText('Warm-up set 1: 50 kg × 8')).toBeTruthy();
  expect(screen.getByLabelText('Warm-up set 3: 85 kg × 2')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Warm-up set 1: 50 kg × 8'));
});

it('setup: "Haven’t trained in a while" starts easing back in', async () => {
  const draft = { name: 'Sam', dob: '1999-01-01', sex: 'male' as const, heightCm: 180, weightKg: 80, experience: 'beginner' as const, injuries: [], build: 'general' as const, measuringEnabled: false };
  await renderScreen(<Onboarding initialStep="health" initialDraft={draft} />);
  await fireEvent.press(screen.getByLabelText('Haven’t trained in a while'));
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));      // → week
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));      // → body check
  await fireEvent.press(screen.getByRole('button', { name: 'Skip for now' }));
  await fireEvent.press(screen.getByRole('button', { name: /Start training/ }));
  expect(useAppStore.getState().training.comeback).toBeDefined();
});
