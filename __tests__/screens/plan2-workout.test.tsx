/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { Alert } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('@/services/restTimer', () => ({ setRestAlert: jest.fn(),
  DEFAULT_REST_SEC: 90,
  ensureNotificationPermission: jest.fn(async () => true),
  startRest: jest.fn(async (s: number, now: number) => ({ endsAt: now + s * 1000, notificationId: null })),
  cancelRest: jest.fn(async () => {}),
  restRemainingMs: (e: number, n: number) => Math.max(0, e - n),
}));
jest.mock('@/services/haptics', () => ({ buzz: jest.fn() }));
jest.mock('@/services/location', () => ({ suggestGym: jest.fn(async () => null), currentPosition: jest.fn(async () => null) }));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

import { useAppStore } from '@/state/useAppStore';
import { FULL_GYM_EQUIPMENT } from '@/domain/catalog';
import { emptyAppData } from '@/domain/types';
import { WorkoutSetup } from '@/features/workout/WorkoutSetup';
import { ActiveWorkout } from '@/features/workout/ActiveWorkout';
import { SummaryScreen } from '@/features/workout/SummaryScreen';

/** Exercise actions live behind the ⋯ menu of the open exercise; open the exercise first if it is under Up next. */
async function openMenu(name: string) {
  const open = screen.queryByRole('button', { name: `Open ${name}` });
  if (open) await fireEvent.press(open);
  await fireEvent.press(screen.getByRole('button', { name: `More for ${name}` }));
}

const profile = { name: 'Jordan', dob: '1999-01-01', sex: 'male' as const, heightCm: 178, weightKg: 84, experience: 'intermediate' as const, injuries: [], build: 'muscle' as const, measuringEnabled: false };

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation((_t, _b, buttons) => buttons?.find((x) => x.style === 'destructive')?.onPress?.());
  const s = useAppStore.getState();
  s.replaceAll({ ...emptyAppData });
  s.completeOnboarding(profile);
  s.upsertGym({ id: 'g', name: 'Zone Fitness Blue Route', equipment: FULL_GYM_EQUIPMENT, isHome: false });
  s.generateRoutineFor('g');
});

it('choosing Medium starts a session prefilled from targets', async () => {
  useAppStore.setState({ targets: { bench_press: { weightKg: 60, reps: 10, failStreak: 0 } } });
  await renderScreen(<WorkoutSetup />);
  await fireEvent.press(screen.getByRole('button', { name: 'Zone Fitness Blue Route' }));
  await fireEvent.press(screen.getByRole('button', { name: /^Medium/ }));
  const a = useAppStore.getState().active!;
  expect(a.plan!.intensity).toBe('medium');
  const bench = a.exercises.find((l) => l.exerciseId === 'bench_press')!;
  expect(bench.sets[0]).toMatchObject({ weightKg: 60, reps: 10, done: false });
  expect(a.firstSetAt).toBeUndefined();
});

it('Build-up is offered as a visible choice', async () => {
  await renderScreen(<WorkoutSetup />);
  await fireEvent.press(screen.getByRole('button', { name: 'Zone Fitness Blue Route' }));
  expect(screen.getByText('Starts easy, gets a bit harder as you go')).toBeTruthy();
});

describe('during a planned workout', () => {
  beforeEach(() => {
    const s = useAppStore.getState();
    s.startPlannedSession('g', 'medium', Date.now());
    s.dispatchSession({ type: 'startFirstSet', now: Date.now() });
  });

  it('Machine taken → Swap replaces the exercise with an available alternative', async () => {
    await renderScreen(<ActiveWorkout />);
    const before = useAppStore.getState().active!.exercises.map((l) => l.exerciseId);
    await openMenu('Bench Press');
    await fireEvent.press(screen.getByRole('button', { name: 'Machine taken for Bench Press' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Swap: Dumbbell Bench Press' }));
    const after = useAppStore.getState().active!.exercises.map((l) => l.exerciseId);
    expect(after[before.indexOf('bench_press')]).toBe('db_bench_press');
    expect(after.filter((id) => id !== 'db_bench_press')).toEqual(before.filter((id) => id !== 'bench_press'));
  });

  it('Machine taken → Do something else first moves it one place later', async () => {
    await renderScreen(<ActiveWorkout />);
    const before = useAppStore.getState().active!.exercises.map((l) => l.exerciseId);
    await openMenu('Bench Press');
    await fireEvent.press(screen.getByRole('button', { name: `Machine taken for Bench Press` }));
    await fireEvent.press(screen.getByRole('button', { name: 'Do something else first' }));
    const after = useAppStore.getState().active!.exercises.map((l) => l.exerciseId);
    expect(after.indexOf('bench_press')).toBe(before.indexOf('bench_press') + 1);
  });

  it('I’m done with nothing ticked discards instead of saving', async () => {
    await renderScreen(<ActiveWorkout />);
    await fireEvent.press(screen.getByRole('button', { name: 'I’m done' }));
    expect(useAppStore.getState().active).toBeNull();
    expect(useAppStore.getState().sessions).toHaveLength(0);
  });

  it('I’m done ends early and is remembered', async () => {
    await renderScreen(<ActiveWorkout />);
    await fireEvent.press(screen.getAllByRole('button', { name: 'Mark set 1 done' })[0]);
    await fireEvent.press(screen.getByRole('button', { name: 'I’m done' }));
    expect(useAppStore.getState().active).toBeNull();
    expect(useAppStore.getState().sessions[0].plan!.endedEarly).toBe(true);
  });

  it('I’ve still got more adds an exercise and is remembered', async () => {
    await renderScreen(<ActiveWorkout />);
    const n = useAppStore.getState().active!.exercises.length;
    await fireEvent.press(screen.getByRole('button', { name: 'I’ve still got more' }));
    expect(useAppStore.getState().active!.plan!.wantedMore).toBe(true);
    expect(useAppStore.getState().active!.exercises.length).toBe(n + 1);
  });
});

it('the summary reveals how far a build-up went', async () => {
  useAppStore.setState({ sessions: [{ id: 's', gymId: 'g', openedAt: 0, firstSetAt: 0, finishedAt: 1, pauses: [], exercises: [],
    plan: { routineDayId: 'd', intensity: 'buildup', targetMinutes: 60, plannedSets: 4, reached: { startFactor: 0.75, endFactor: 1.05 } } }] });
  await renderScreen(<SummaryScreen />);
  expect(screen.getByText(/You started on easy \(75%\) and finished at hard effort \(105%\)/)).toBeTruthy();
});

it('shows the exercise guide during a workout', async () => {
  const s = useAppStore.getState();
  s.startPlannedSession('g', 'medium', Date.now());
  s.dispatchSession({ type: 'startFirstSet', now: Date.now() });
  await renderScreen(<ActiveWorkout />);
  await openMenu('Bench Press');
  await fireEvent.press(screen.getByRole('button', { name: 'How to do Bench Press' }));
  expect(screen.getByText('Lower to mid-chest, elbows about 45° from your body')).toBeTruthy();
  expect(screen.getByText('Bouncing the bar off your chest')).toBeTruthy();
});
