/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('@/services/reminders', () => ({ syncGymReminders: jest.fn(async () => 0) }));
jest.mock('@/services/location', () => ({ suggestGym: jest.fn(async () => null), currentPosition: jest.fn(async () => null) }));

import { useAppStore } from '@/state/useAppStore';
import { emptyAppData, type DaySchedule } from '@/domain/types';
import { defaultSchedule, weekdayIndex } from '@/domain/schedule';
import { ScheduleScreen } from '@/features/schedule/ScheduleScreen';
import { RoutineScreen } from '@/features/routine/RoutineScreen';
import { HomeScreen } from '@/features/home/HomeScreen';
import { Onboarding } from '@/features/onboarding/Onboarding';

const profile = { name: 'Jordan', dob: '1999-01-01', sex: 'male' as const, heightCm: 178, weightKg: 84, experience: 'beginner' as const, injuries: [], build: 'cut' as const, measuringEnabled: false };
const d = (type: DaySchedule['type']): DaySchedule => ({ type, start: '08:00', end: '17:00', commuteMin: 0 });

beforeEach(() => {
  useAppStore.getState().replaceAll({ ...emptyAppData });
  useAppStore.getState().completeOnboarding(profile);
});

it('suggests Tue/Thu/Sat for the owner’s week and saves it', async () => {
  useAppStore.getState().setSchedule({ ...defaultSchedule(), days: [d('office'), d('home'), d('office'), d('home'), d('home'), d('off'), d('off')] });
  await renderScreen(<ScheduleScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Suggest gym days for me' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save my week' }));
  expect(useAppStore.getState().schedule!.gymDays).toEqual([1, 3, 5]);
});

it('home asks to plan the week when there is no schedule', async () => {
  await renderScreen(<HomeScreen />);
  expect(screen.getByText('Plan your week')).toBeTruthy();
});

it('home shows today’s routine day on a gym day', async () => {
  useAppStore.getState().generateRoutineFor('home');
  useAppStore.getState().setSchedule({ ...defaultSchedule(), gymDays: [weekdayIndex(new Date())] });
  await renderScreen(<HomeScreen />);
  expect(screen.getByText(/^Today: Full body A/)).toBeTruthy();
});

it('home offers train anyway on a rest day', async () => {
  useAppStore.getState().generateRoutineFor('home');
  useAppStore.getState().setSchedule({ ...defaultSchedule(), gymDays: [(weekdayIndex(new Date()) + 1) % 7] });
  await renderScreen(<HomeScreen />);
  expect(screen.getByText(/Rest day/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Train anyway' })).toBeTruthy();
});

it('replacing an exercise in the routine updates the store', async () => {
  useAppStore.getState().upsertGym({ id: 'g', name: 'Zone', equipment: ['barbell', 'bench', 'dumbbells'], isHome: false });
  useAppStore.getState().generateRoutineFor('g');
  await renderScreen(<RoutineScreen />);
  await fireEvent.press(screen.getAllByRole('button', { name: 'Change Bench Press' })[0]);
  await fireEvent.press(screen.getByRole('button', { name: 'Dumbbell Bench Press' }));
  const first = useAppStore.getState().routine!.days[0].slots.find((s) => s.slot === 'h_push');
  expect(first!.exerciseId).toBe('db_bench_press');
});

it('finishing onboarding creates a routine and a schedule', async () => {
  useAppStore.getState().replaceAll({ ...emptyAppData });
  await renderScreen(<Onboarding initialStep="build" initialDraft={profile} />);
  await fireEvent.press(screen.getByRole('button', { name: /^Start training/ }));
  expect(useAppStore.getState().routine).not.toBeNull();
  expect(useAppStore.getState().schedule!.gymDays).toHaveLength(3);
});

it('saving a fresh week as an existing user suggests gym days', async () => {
  await renderScreen(<ScheduleScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Save my week' }));
  expect(useAppStore.getState().schedule!.gymDays).toHaveLength(3);
});

it('7: routine can move an exercise down and swap in any library exercise', async () => {
  useAppStore.getState().upsertGym({ id: 'g', name: 'Zone', equipment: ['barbell', 'bench', 'dumbbells'], isHome: false });
  useAppStore.getState().generateRoutineFor('g');
  const first = () => useAppStore.getState().routine!.days[0].slots;
  const [a, b] = first().map((x) => x.exerciseId);
  await renderScreen(<RoutineScreen />);
  await fireEvent.press(screen.getAllByRole('button', { name: 'Move Goblet Squat down' })[0]);
  expect(first().slice(0, 2).map((x) => x.exerciseId)).toEqual([b, a]);
  await fireEvent.press(screen.getAllByRole('button', { name: 'Change Bench Press' })[0]);
  await fireEvent.press(screen.getByRole('button', { name: 'Pick any exercise' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Hammer Curl' }));
  expect(first().map((x) => x.exerciseId)).toContain('hammer_curl');
});
