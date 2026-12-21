/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
let mockEmail = 'help@example.org';
jest.mock('@/config', () => ({ SUPPORT_URL: '', get REPORT_EMAIL() { return mockEmail; }, UPDATE_MANIFEST_URL: '' }));
jest.mock('@/services/errorLog', () => ({ reportProblem: jest.fn(async () => {}), installErrorLog: jest.fn(), lastError: () => null }));

import { reportProblem } from '@/services/errorLog';
import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { SettingsScreen } from '@/features/profile/SettingsScreen';

const profile = { name: 'J', dob: '1999-01-01', sex: 'male' as const, heightCm: 180, weightKg: 80, experience: 'beginner' as const, injuries: [], build: 'general' as const, measuringEnabled: false };
beforeEach(() => { useAppStore.getState().replaceAll({ ...emptyAppData }); useAppStore.getState().completeOnboarding(profile); });

it('Report a problem opens the email report when an address is set', async () => {
  await renderScreen(<SettingsScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Report a problem' }));
  expect(reportProblem).toHaveBeenCalled();
});

it('hidden while there is no address', async () => {
  mockEmail = '';
  await renderScreen(<SettingsScreen />);
  expect(screen.queryByRole('button', { name: 'Report a problem' })).toBeNull();
});
