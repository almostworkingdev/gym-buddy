/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
const manifest = { version: '1.8.0', versionCode: 99, notes: 'New stuff', apk: { url: 'https://raw.githubusercontent.com/a/b/apk/x.apk', sha256: 'a'.repeat(64), bytes: 60_000_000, abi: 'arm64-v8a' } };
let mockNext: unknown = { checked: true, update: manifest };
let mockInstall: (m: unknown, p: (f: number) => void) => Promise<void> = async (_m, p) => { p(0.5); };
jest.mock('@/services/updater', () => ({
  checkForUpdate: jest.fn(async () => mockNext),
  downloadAndInstall: jest.fn((m: unknown, p: (f: number) => void) => mockInstall(m, p)),
}));

import { checkForUpdate, downloadAndInstall } from '@/services/updater';
import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { UpdateBanner } from '@/features/home/UpdateBanner';

beforeEach(() => { jest.clearAllMocks(); mockNext = { checked: true, update: manifest }; mockInstall = async (_m, p) => { p(0.5); }; useAppStore.getState().replaceAll({ ...emptyAppData }); });

it('shows the update and installs it', async () => {
  await renderScreen(<UpdateBanner />);
  expect(await screen.findByText('Update to 1.8.0')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Update (60 MB)' }));
  expect(downloadAndInstall).toHaveBeenCalled();
});

it('checks at most once a day unless forced', async () => {
  useAppStore.getState().setLastUpdateCheck(Date.now());
  await renderScreen(<UpdateBanner />);
  expect(checkForUpdate).not.toHaveBeenCalled();
  await renderScreen(<UpdateBanner force />);
  await waitFor(() => expect(checkForUpdate).toHaveBeenCalled());
});

it('nothing newer → nothing shown, onNone called', async () => {
  mockNext = { checked: true, update: null };
  const onNone = jest.fn();
  await renderScreen(<UpdateBanner force onNone={onNone} />);
  await waitFor(() => expect(onNone).toHaveBeenCalled());
  expect(screen.queryByText(/Update to/)).toBeNull();
});

it('offline: the check does not count, so it tries again next launch', async () => {
  mockNext = { checked: false, update: null };
  const onNone = jest.fn();
  await renderScreen(<UpdateBanner force onNone={onNone} />);
  expect(await screen.findByText(/Couldn’t reach GitHub/)).toBeTruthy();
  expect(useAppStore.getState().settings.lastUpdateCheck).toBeUndefined();
  expect(onNone).not.toHaveBeenCalled();
});

it('a download that does not match the release says so (not "check your connection")', async () => {
  mockInstall = async () => { throw new Error('bad-download'); };
  await renderScreen(<UpdateBanner />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Update (60 MB)' }));
  expect(await screen.findByText(/didn’t match the release/)).toBeTruthy();
});
