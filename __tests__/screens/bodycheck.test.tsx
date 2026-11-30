/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));

import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { Onboarding } from '@/features/onboarding/Onboarding';
import { BodyCheckScreen } from '@/features/profile/BodyCheckScreen';

const draft = { name: 'Sam', dob: '1999-01-01', sex: 'male' as const, heightCm: 180, weightKg: 80, experience: 'beginner' as const, injuries: [], build: null, measuringEnabled: false };
beforeEach(() => { useAppStore.getState().replaceAll({ ...emptyAppData }); });

it('onboarding body check shows an estimate and saves the measurements', async () => {
  await renderScreen(<Onboarding initialStep="check" initialDraft={draft} />);
  expect(screen.getByRole('button', { name: 'Skip for now' })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('waist measurement'), '85');
  await fireEvent.changeText(screen.getByLabelText('neck measurement'), '38');
  expect(screen.getByLabelText(/Body fat about \d/)).toBeTruthy();
  expect(screen.getByText('Your build (estimate)')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Choose my build' }));
  await fireEvent.press(screen.getByRole('button', { name: /Start training/ }));
  const st = useAppStore.getState();
  expect(st.profile?.measuringEnabled).toBe(true);
  expect(st.bodyLogs[0].cm).toEqual({ waist: 85, neck: 38 });
});

it('skipping keeps the rough BMI read', async () => {
  await renderScreen(<Onboarding initialStep="check" initialDraft={draft} />);
  expect(screen.getByText(/can’t tell muscle from fat/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Skip for now' }));
  expect(screen.getByText('Pick your build')).toBeTruthy();
});

it('profile body check suggests (but does not force) a different build', async () => {
  useAppStore.getState().completeOnboarding({ ...draft, build: 'cut' });
  await renderScreen(<BodyCheckScreen />);
  await fireEvent.changeText(screen.getByLabelText('waist measurement'), '78');
  await fireEvent.changeText(screen.getByLabelText('neck measurement'), '40');
  await fireEvent.press(screen.getByRole('button', { name: 'Save measurements' }));
  expect(useAppStore.getState().profile?.build).toBe('cut');
  expect(screen.getByRole('button', { name: /Switch to/ })).toBeTruthy();
});
