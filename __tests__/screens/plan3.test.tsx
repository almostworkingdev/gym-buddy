/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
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
import { ProgressScreen } from '@/features/progress/ProgressScreen';
import { CheckInScreen } from '@/features/progress/CheckInScreen';
import { HomeScreen } from '@/features/home/HomeScreen';

const profile = { name: 'Jordan', dob: '1999-01-01', sex: 'male' as const, heightCm: 178, weightKg: 84, experience: 'beginner' as const, injuries: [], build: 'muscle' as const, measuringEnabled: true };

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation((_t, _b, btns) => btns?.find((x) => x.style === 'destructive')?.onPress?.());
  useAppStore.getState().replaceAll({ ...emptyAppData });
  useAppStore.getState().completeOnboarding(profile);
});

it('one weight entry shows no change and asks for one more', async () => {
  useAppStore.getState().addBodyLog({ at: Date.now(), weightKg: 84 });
  await renderScreen(<ProgressScreen />);
  expect(screen.getAllByText('Log one more to see a trend').length).toBeGreaterThan(0);
  expect(screen.getByLabelText('Change this week: —')).toBeTruthy();
});

it('logging weight in lb stores kg', async () => {
  useAppStore.getState().setUnits('imperial');
  await renderScreen(<ProgressScreen />);
  await fireEvent.changeText(screen.getByLabelText('New weight'), '180');
  await fireEvent.press(screen.getByRole('button', { name: 'Log weight' }));
  expect(useAppStore.getState().bodyLogs[0].weightKg).toBeCloseTo(81.65, 1);
});

it('a missing photo file is hidden, not crashed on', async () => {
  useAppStore.getState().addBodyLog({ at: 1, photo: 'file:///missing.jpg' });
  useAppStore.getState().addBodyLog({ at: 2, photo: 'file:///ok.jpg' });
  await renderScreen(<ProgressScreen />);
  expect(screen.getAllByLabelText(/^Progress photo/)).toHaveLength(1);
});

it('check-in "too easy" raises targets and clears the Home prompt', async () => {
  useAppStore.setState({ targets: { bench_press: { weightKg: 60, reps: 10, failStreak: 0 } } });
  useAppStore.getState().startSession('home');
  useAppStore.getState().finishSession(Date.now());
  await renderScreen(<HomeScreen />);
  expect(screen.getByText('Weekly check-in')).toBeTruthy();
  await screen.unmount();
  await renderScreen(<CheckInScreen />);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Too easy' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save check-in' }));
  expect(useAppStore.getState().targets.bench_press.weightKg).toBe(62.5);
  await renderScreen(<HomeScreen />);
  expect(screen.queryByText('Weekly check-in')).toBeNull();
});

describe('review fixes', () => {
  const due = () => { useAppStore.getState().startSession('home'); useAppStore.getState().finishSession(Date.now()); };

  it('Home drops the check-in card right after a skip', async () => {
    due();
    await renderScreen(<HomeScreen />);
    expect(screen.getByText('Weekly check-in')).toBeTruthy();
    await act(async () => useAppStore.getState().submitCheckIn('skip', {}, Date.now()));
    expect(screen.queryByText('Weekly check-in')).toBeNull();
  });

  it('when no check-in is due, the screen only logs body numbers', async () => {
    await renderScreen(<CheckInScreen />);
    expect(screen.queryByRole('checkbox', { name: 'Too easy' })).toBeNull();
  });

  it('a due check-in needs a feel before it saves', async () => {
    due();
    await renderScreen(<CheckInScreen />);
    expect(screen.getByRole('button', { name: 'Save check-in' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'About right' }));
    expect(screen.getByRole('button', { name: 'Save check-in' })).not.toBeDisabled();
  });

  it('a weight entry can be deleted', async () => {
    useAppStore.getState().addBodyLog({ at: 1, weightKg: 840 });
    await renderScreen(<ProgressScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^Delete entry/ }));
    expect(useAppStore.getState().bodyLogs).toHaveLength(0);
  });
});

it('Home shows a fact of the day', async () => {
  await renderScreen(<HomeScreen />);
  expect(screen.getByText('Did you know?')).toBeTruthy();
});

it('charts read out their values for screen readers', async () => {
  useAppStore.getState().addBodyLog({ at: 1, weightKg: 85 });
  useAppStore.getState().addBodyLog({ at: 2, weightKg: 83.5 });
  await renderScreen(<ProgressScreen />);
  expect(screen.getByLabelText('Body weight over time in kg: from 85 to 83.5')).toBeTruthy();
});

it('tells you when the camera is blocked', async () => {
  const { takeOrPickPhoto } = jest.requireMock('@/services/photos');
  takeOrPickPhoto.mockRejectedValueOnce(new Error('camera-denied'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await renderScreen(<ProgressScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Take photo' }));
  expect(alert).toHaveBeenCalledWith('Camera blocked', expect.stringContaining('Settings'));
});
