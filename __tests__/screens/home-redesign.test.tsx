/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('@/services/photos', () => ({ photoExists: (uri: string) => !uri.includes('missing'), takeOrPickPhoto: jest.fn(async () => null), deletePhoto: jest.fn() }));
jest.mock('@/services/location', () => ({ suggestGym: jest.fn(async () => null), currentPosition: jest.fn(async () => null) }));

import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { defaultSchedule, weekdayIndex } from '@/domain/schedule';
import { HomeScreen } from '@/features/home/HomeScreen';

const profile = { name: 'Jordan', dob: '1999-01-01', sex: 'male' as const, heightCm: 178, weightKg: 84, experience: 'beginner' as const, injuries: [], build: 'muscle' as const, measuringEnabled: true };

beforeEach(() => {
  useAppStore.getState().replaceAll({ ...emptyAppData });
  useAppStore.getState().completeOnboarding(profile);
});

it('Home shows only the first reminder that is due', async () => {
  useAppStore.getState().startSession('home');
  useAppStore.getState().finishSession(Date.now());   // check-in now due, and there is no schedule yet
  await renderScreen(<HomeScreen />);
  expect(screen.getByText('Weekly check-in')).toBeTruthy();
  expect(screen.queryByText('Plan your week')).toBeNull();
});

it('Home names today’s workout in big type under a short summary line', async () => {
  useAppStore.getState().generateRoutineFor('home');
  useAppStore.getState().setSchedule({ ...defaultSchedule(), gymDays: [weekdayIndex(new Date())] });
  await renderScreen(<HomeScreen />);
  expect(screen.getByText('Full body A')).toBeTruthy();
  expect(screen.getByText(/^Today · \d+ exercises · about \d+ min$/)).toBeTruthy();
});
