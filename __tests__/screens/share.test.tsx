/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => mockParams }));
let mockPayloads: { value: string; shareType: string }[] = [];
jest.mock('expo-sharing', () => ({ getSharedPayloads: () => mockPayloads, clearSharedPayloads: jest.fn() }));
let mockSupport = 'ok';
let mockInstalled = false;
jest.mock('@/services/speechModel', () => ({
  MODEL: { mb: 31 },
  phoneSupport: () => mockSupport,
  modelInstalled: () => mockInstalled,
  downloadModel: jest.fn(async (cb: (f: number) => void) => { cb(1); mockInstalled = true; }),
}));
jest.mock('@/services/recipeReader', () => ({
  cancelRead: jest.fn(),
  readMedia: jest.fn(async () => ({ screenLines: ['200g chicken breast', '200g chicken breast'], spoken: 'then add two eggs' })),
}));

import { router } from 'expo-router';
import { readMedia } from '@/services/recipeReader';
import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { ShareIntakeScreen } from '@/features/food/ShareIntakeScreen';
import { ReadMediaScreen } from '@/features/food/ReadMediaScreen';
import { ImportRecipeScreen } from '@/features/food/ImportRecipeScreen';

const profile = { name: 'J', dob: '1999-01-01', sex: 'male' as const, heightCm: 178, weightKg: 84, experience: 'beginner' as const, injuries: [], build: 'muscle' as const, measuringEnabled: false };
const video = JSON.stringify([{ uri: 'content://v/1', kind: 'video' }]);
beforeEach(() => {
  jest.clearAllMocks(); mockParams = {}; mockPayloads = []; mockSupport = 'ok'; mockInstalled = false;
  useAppStore.getState().replaceAll({ ...emptyAppData }); useAppStore.getState().completeOnboarding(profile);
});

it('a shared TikTok link opens the import and reads it', async () => {
  mockPayloads = [{ value: 'look https://www.tiktok.com/@a/video/1', shareType: 'text' }];
  await renderScreen(<ShareIntakeScreen />);
  expect(router.replace).toHaveBeenCalledWith({ pathname: '/recipes/import', params: { link: 'https://www.tiktok.com/@a/video/1', auto: '1' } });
});

it('import reads straight away when opened from a share', async () => {
  const f = jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ title: '200g chicken breast' }) } as Response);
  mockParams = { link: 'https://www.tiktok.com/@a/video/1', auto: '1' };
  await renderScreen(<ImportRecipeScreen />);
  await waitFor(() => expect(router.replace).toHaveBeenCalled());
  expect(f).toHaveBeenCalledTimes(1);
  expect((router.replace as jest.Mock).mock.calls[0][0].pathname).toBe('/recipes/edit');
  f.mockRestore();
});

it('video: asks first, downloads on opt-in, then listens', async () => {
  mockParams = { files: video };
  await renderScreen(<ReadMediaScreen />);
  expect(readMedia).not.toHaveBeenCalled();
  expect(screen.getByText(/should handle this well/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Download (31 MB) and listen' }));
  await waitFor(() => expect(router.replace).toHaveBeenCalled());
  expect((readMedia as jest.Mock).mock.calls[0][1]).toBe(true);
  expect(useAppStore.getState().settings.listenVideos).toBe('on');
  const params = (router.replace as jest.Mock).mock.calls[0][0].params;
  expect(JSON.parse(params.ingredients)).toHaveLength(2); // chicken (deduped) + eggs (spoken)
});

it('"Don\'t ask again" reads on-screen text only and remembers', async () => {
  mockParams = { files: video };
  await renderScreen(<ReadMediaScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Don’t ask again' }));
  await waitFor(() => expect(readMedia).toHaveBeenCalled());
  expect((readMedia as jest.Mock).mock.calls[0][1]).toBe(false);
  expect(useAppStore.getState().settings.listenVideos).toBe('off');
});

it('unsupported phone or screenshots only: no question', async () => {
  mockSupport = 'unsupported';
  mockParams = { files: video };
  await renderScreen(<ReadMediaScreen />);
  await waitFor(() => expect(readMedia).toHaveBeenCalled());
  expect((readMedia as jest.Mock).mock.calls[0][1]).toBe(false);
});
