/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { readFileSync } from 'fs';
import { fireEvent, screen } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('@/services/backupIO', () => ({ exportBackupFile: jest.fn(), pickBackupText: jest.fn() }));
jest.mock('@/config', () => ({ SUPPORT_URL: 'https://example.org/support' }));

import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { PRIVACY_POLICY } from '@/content/privacy';
import { PrivacyScreen } from '@/features/profile/PrivacyScreen';
import { ProfileScreen } from '@/features/profile/ProfileScreen';
import { SettingsScreen } from '@/features/profile/SettingsScreen';
import { router } from 'expo-router';

const profile = { name: 'Jordan', dob: '1999-01-01', sex: 'male' as const, heightCm: 178, weightKg: 84, experience: 'beginner' as const, injuries: [], build: 'cut' as const, measuringEnabled: false };
beforeEach(() => { useAppStore.getState().replaceAll({ ...emptyAppData }); useAppStore.getState().completeOnboarding(profile); });

it('the privacy page in the app matches docs/privacy-policy.md', () => {
  expect(readFileSync('docs/privacy-policy.md', 'utf8').trim()).toBe(PRIVACY_POLICY.trim());
});

it('privacy screen says nothing leaves the phone', async () => {
  await renderScreen(<PrivacyScreen />);
  expect(screen.getByText(/stays on your phone/)).toBeTruthy();
});

it('settings links to the privacy policy and shows the version', async () => {
  await renderScreen(<SettingsScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Privacy policy' }));
  expect(router.push).toHaveBeenCalledWith('/privacy');
  expect(screen.getByText(/^Version /)).toBeTruthy();
});

it('support button opens the donation page', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await renderScreen(<SettingsScreen />);
  await fireEvent.press(screen.getByRole('button', { name: /Support Gym Buddy/ }));
  expect(open).toHaveBeenCalledWith('https://example.org/support');
});

describe('changing goal or experience', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation((_t, _b, btns) => btns?.find((b) => b.text === 'Rebuild')?.onPress?.());
    useAppStore.getState().generateRoutineFor('home');
    useAppStore.getState().setSchedule({ days: Array.from({ length: 7 }, () => ({ type: 'home' as const, start: '08:00', end: '17:00', commuteMin: 0 })), trainPref: 'after', gymDays: [0, 2, 4], gymDaysCustom: false, reminder: { enabled: false, time: '17:30' } });
  });
  it('offers to rebuild the routine for a new goal', async () => {
    await renderScreen(<ProfileScreen />);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Get stronger' }));
    expect(useAppStore.getState().routine!.basis.build).toBe('strength');
  });
  it('a new experience level changes days per week and re-suggests gym days', async () => {
    await renderScreen(<ProfileScreen />);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Been training a while' }));
    expect(useAppStore.getState().routine!.days).toHaveLength(4);
    expect(useAppStore.getState().schedule!.gymDays).toHaveLength(4);
  });
});
