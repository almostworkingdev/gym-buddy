/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { StyleSheet } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('@/services/restTimer', () => ({ setRestAlert: jest.fn(), DEFAULT_REST_SEC: 90, installNotificationHandler: jest.fn(),
  ensureNotificationPermission: jest.fn(async () => true),
  startRest: jest.fn(async (s: number, now: number) => ({ endsAt: now + s * 1000, notificationId: null })),
  cancelRest: jest.fn(async () => {}),
  restRemainingMs: (e: number, n: number) => Math.max(0, e - n),
}));
jest.mock('@/services/haptics', () => ({ buzz: jest.fn() }));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { ActiveWorkout } from '@/features/workout/ActiveWorkout';
import { currentLogId } from '@/features/workout/current';

const log = (id: string, done: boolean[]) => ({ id, sets: done.map((d) => ({ done: d })) });

describe('currentLogId', () => {
  it('returns the first log when nothing is done', () => {
    expect(currentLogId([log('a', [false]), log('b', [false])], null)).toBe('a');
  });
  it('skips a fully done log', () => {
    expect(currentLogId([log('a', [true, true]), log('b', [false])], null)).toBe('b');
  });
  it('keeps the chosen log', () => {
    expect(currentLogId([log('a', [false]), log('b', [false])], 'b')).toBe('b');
  });
  it('falls back to the first unfinished when the chosen log is gone', () => {
    expect(currentLogId([log('a', [true]), log('b', [false])], 'gone')).toBe('b');
  });
  it('returns null when everything is done and nothing is chosen', () => {
    expect(currentLogId([log('a', [true]), log('b', [true])], null)).toBeNull();
  });
});

describe('workout screen', () => {
  beforeEach(() => {
    const s = useAppStore.getState();
    s.replaceAll({ ...emptyAppData });
    s.startSession('g');
    s.dispatchSession({ type: 'addExercise', exerciseId: 'bench_press', now: 1 });
    s.dispatchSession({ type: 'addExercise', exerciseId: 'overhead_press', now: 1 });
    s.dispatchSession({ type: 'addSet', logId: useAppStore.getState().active!.exercises[0].id });
  });

  it('shows set rows only for the open exercise; Up next opens another', async () => {
    await renderScreen(<ActiveWorkout />);
    expect(screen.getAllByLabelText(/^Set \d weight$/)).toHaveLength(2);
    await fireEvent.press(screen.getByRole('button', { name: 'Open Overhead Press' }));
    expect(screen.getAllByLabelText(/^Set \d weight$/)).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Open Bench Press' })).toBeTruthy();
  });

  it('keeps the exercise actions behind the ⋯ menu', async () => {
    await renderScreen(<ActiveWorkout />);
    expect(screen.queryByRole('button', { name: 'How to do Bench Press' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'More for Bench Press' }));
    expect(screen.getByRole('button', { name: 'How to do Bench Press' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove Bench Press' })).toBeTruthy();
  });

  it('only the next undone set gets the big orange done button', async () => {
    await renderScreen(<ActiveWorkout />);
    const style = (name: string) => StyleSheet.flatten(screen.getByRole('button', { name }).props.style);
    expect(style('Mark set 1 done')).toMatchObject({ width: 56, backgroundColor: '#FF6B35' });
    expect(style('Mark set 2 done')).toMatchObject({ width: 48 });
    expect(style('Mark set 2 done').backgroundColor).not.toBe('#FF6B35');
  });

  it('finishing an exercise picked from Up next moves on to the next unfinished one', async () => {
    await renderScreen(<ActiveWorkout />);
    await fireEvent.press(screen.getByRole('button', { name: 'Open Overhead Press' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Mark set 1 done' }));
    expect(screen.getByRole('button', { name: 'More for Bench Press' })).toBeTruthy();
  });

  it('Do something else first skips past finished exercises and opens another', async () => {
    const s = useAppStore.getState();
    s.dispatchSession({ type: 'addExercise', exerciseId: 'push_up', now: 1 });
    const a = useAppStore.getState().active!;
    useAppStore.setState({ active: { ...a, exercises: a.exercises.map((l) => (l.exerciseId === 'overhead_press' ? { ...l, sets: l.sets.map((x) => ({ ...x, done: true })) } : l)) } });
    await renderScreen(<ActiveWorkout />);
    await fireEvent.press(screen.getByRole('button', { name: 'More for Bench Press' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Machine taken for Bench Press' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Do something else first' }));
    expect(useAppStore.getState().active!.exercises.map((l) => l.exerciseId)).toEqual(['overhead_press', 'push_up', 'bench_press']);
    expect(screen.getByRole('button', { name: 'More for Push-up' })).toBeTruthy();
  });

  it('still renders when every set is done', async () => {
    const a = useAppStore.getState().active!;
    useAppStore.setState({ active: { ...a, exercises: a.exercises.map((l) => ({ ...l, sets: l.sets.map((x) => ({ ...x, done: true })) })) } });
    await renderScreen(<ActiveWorkout />);
    expect(screen.queryByText('Up next')).toBeNull();
    expect(screen.getByRole('button', { name: 'Open Bench Press' })).toBeTruthy(); // finished ones stay reachable under Done
    expect(screen.getByRole('button', { name: 'Finish' })).toBeTruthy();
  });
});

describe('warm-up sets in the workout', () => {
  beforeEach(() => {
    const s = useAppStore.getState();
    s.replaceAll({ ...emptyAppData });
    s.startSession('g');
    for (const id of ['bench_press', 'overhead_press', 'lat_pulldown']) s.dispatchSession({ type: 'addExercise', exerciseId: id, now: 1 });
  });

  it('show on each lift whose main muscle is still cold, even without a known weight', async () => {
    await renderScreen(<ActiveWorkout />);
    expect(screen.getByLabelText('Warm-up set 1: light × 12')).toBeTruthy(); // Bench Press, first lift
    await fireEvent.press(screen.getByRole('button', { name: 'Open Overhead Press' }));
    expect(screen.queryByLabelText(/^Warm-up set/)).toBeNull(); // shoulders already worked by bench
    await fireEvent.press(screen.getByRole('button', { name: 'Open Lat Pulldown' }));
    expect(screen.getByLabelText('Warm-up set 1: light × 12')).toBeTruthy(); // back is new
  });
});
