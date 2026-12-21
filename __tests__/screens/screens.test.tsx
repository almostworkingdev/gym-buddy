/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return {
    useAppStore: createAppStore({
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    }),
  };
});
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({}),
  Link: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/services/restTimer', () => ({ setRestAlert: jest.fn(),
  DEFAULT_REST_SEC: 90,
  ensureNotificationPermission: jest.fn(async () => true),
  startRest: jest.fn(async (s: number, now: number) => ({ endsAt: now + s * 1000, notificationId: null })),
  cancelRest: jest.fn(async () => {}),
  restRemainingMs: (e: number, n: number) => Math.max(0, e - n),
}));
jest.mock('@/services/haptics', () => ({ buzz: jest.fn() }));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

import { router } from 'expo-router';
import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { Onboarding } from '@/features/onboarding/Onboarding';
import { WorkoutSetup } from '@/features/workout/WorkoutSetup';
import { ActiveWorkout } from '@/features/workout/ActiveWorkout';
import { HistoryScreen } from '@/features/history/HistoryScreen';

const profile = { name: 'Jordan', dob: '1999-01-01', sex: 'male' as const, heightCm: 180, weightKg: 80, experience: 'beginner' as const, injuries: [], build: 'general' as const, measuringEnabled: false };

beforeEach(() => useAppStore.getState().replaceAll({ ...emptyAppData }));

describe('Onboarding', () => {
  it('blocks under-18s', async () => {
    await renderScreen(<Onboarding />);
    await fireEvent.press(screen.getByRole('button', { name: "Let's go" }));
    await fireEvent.changeText(screen.getByLabelText('Your name'), 'Sam');
    await fireEvent.changeText(screen.getByLabelText('Date of birth'), '2010-05-05');
    expect(screen.getByText(/18 or older/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('marks exactly one build as suggested', async () => {
    await renderScreen(<Onboarding initialStep="build" initialDraft={profile} />);
    expect(screen.getAllByText('Suggested for you')).toHaveLength(1);
  });
});

describe('Workout setup', () => {
  it('leads with the warm-up; skipping it starts the clock', async () => {
    useAppStore.getState().completeOnboarding(profile);
    await renderScreen(<WorkoutSetup />);
    await fireEvent.press(screen.getByRole('button', { name: 'Home / no equipment' }));
    await fireEvent.press(screen.getByRole('button', { name: /^Blank workout/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Push-up' }));
    await fireEvent.press(screen.getByRole('button', { name: /^Warm up · about \d+ min$/ }));
    expect(router.push).toHaveBeenCalledWith('/workout/warmup');
    expect(useAppStore.getState().active?.firstSetAt).toBeUndefined();
    await fireEvent.press(screen.getByRole('button', { name: 'Skip warm-up, start lifting' }));
    expect(useAppStore.getState().active?.firstSetAt).toEqual(expect.any(Number));
  });
});

describe('Active workout', () => {
  it('ticking a set marks it done and opens the rest timer', async () => {
    {
      const s = useAppStore.getState();
      s.completeOnboarding(profile);
      s.startSession('home');
      s.dispatchSession({ type: 'addExercise', exerciseId: 'push_up' });
      s.dispatchSession({ type: 'startFirstSet', now: Date.now() });
    }
    await renderScreen(<ActiveWorkout />);
    await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Mark set 1 done' })); });
    expect(useAppStore.getState().active?.exercises[0].sets[0].done).toBe(true);
    expect(screen.getByText('Rest')).toBeTruthy();
  });
});

describe('History', () => {
  it('shows an empty state with no workouts', async () => {
    await renderScreen(<HistoryScreen />);
    expect(screen.getByText('No workouts yet')).toBeTruthy();
  });
  it('shows one card per workout', async () => {
    {
      const s = useAppStore.getState();
      for (let i = 0; i < 2; i++) { s.startSession('home'); s.finishSession(Date.now()); }
    }
    await renderScreen(<HistoryScreen />);
    expect(screen.getAllByLabelText(/^Workout on/)).toHaveLength(2);
  });
});
