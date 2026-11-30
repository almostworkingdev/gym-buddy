/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
let mockGrant = true;
jest.mock('@/services/health', () => ({
  healthAvailable: jest.fn(async () => true),
  connectHealth: jest.fn(async () => mockGrant),
  todayHealth: jest.fn(async () => ({ activeKcal: 520, steps: 8000 })),
}));

import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { HealthConnectSetting } from '@/features/profile/HealthConnectSetting';

beforeEach(() => { Platform.OS = 'android'; mockGrant = true; useAppStore.getState().replaceAll({ ...emptyAppData }); });
afterAll(() => { Platform.OS = 'ios'; });

it('connecting turns Health Connect on', async () => {
  await renderScreen(<HealthConnectSetting />);
  await waitFor(() => screen.getByRole('button', { name: 'Connect Health Connect' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Connect Health Connect' }));
  await waitFor(() => expect(useAppStore.getState().settings.healthConnect).toBe(true));
});

it('permission denied → stays off, no crash', async () => {
  mockGrant = false;
  await renderScreen(<HealthConnectSetting />);
  await waitFor(() => screen.getByRole('button', { name: 'Connect Health Connect' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Connect Health Connect' }));
  await waitFor(() => expect(screen.getByText(/permission wasn’t given/)).toBeTruthy());
  expect(useAppStore.getState().settings.healthConnect).toBe(false);
});
