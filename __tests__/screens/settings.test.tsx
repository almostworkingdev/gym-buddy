/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}), Link: ({ children }: { children: React.ReactNode }) => children }));

import { router } from 'expo-router';
import { ProfileScreen } from '@/features/profile/ProfileScreen';
import { SettingsScreen } from '@/features/profile/SettingsScreen';
import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';

beforeEach(() => {
  useAppStore.getState().replaceAll({ ...emptyAppData });
  useAppStore.getState().completeOnboarding({ name: 'Jordan', dob: '1999-01-01', sex: 'male', heightCm: 178, weightKg: 84, experience: 'beginner', injuries: [], build: 'muscle', measuringEnabled: true });
});

it('Settings holds the app settings', async () => {
  await renderScreen(<SettingsScreen />);
  expect(screen.getByText('Rest timer alert')).toBeTruthy();
  expect(screen.getByText('Units')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Export backup' })).toBeTruthy();
});

it('You links to Settings and no longer holds them', async () => {
  await renderScreen(<ProfileScreen />);
  expect(screen.queryByRole('button', { name: 'Export backup' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Settings' }));
  expect(router.push).toHaveBeenCalledWith('/settings');
  await fireEvent.press(screen.getByRole('button', { name: 'Your goal' }));
  expect(router.push).toHaveBeenCalledWith('/goal');
});
