/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/services/haptics', () => ({ buzz: jest.fn() }));

import { buzz } from '@/services/haptics';
import { RestSheet } from '@/features/workout/RestSheet';
import { createAppStore } from '@/state/store';

const base = { totalMs: 90_000, onAdd: jest.fn(), onSkip: jest.fn(), onDone: jest.fn() };
beforeEach(() => jest.clearAllMocks());

it('offers to keep this rest length for the exercise, and hides once it is saved', async () => {
  const onSave = jest.fn();
  const r = await renderScreen(<RestSheet {...base} endsAt={Date.now() + 60_000} save={{ name: 'Squat', sec: 150, onSave }} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Always rest 2:30 for Squat' }));
  expect(onSave).toHaveBeenCalledWith(150);
  await r.rerender(<RestSheet {...base} endsAt={Date.now() + 60_000} save={{ name: 'Squat', sec: 150, savedSec: 150, onSave }} />);
  expect(screen.queryByRole('button', { name: /Always rest/ })).toBeNull();
});

it('"sound only" does not vibrate when rest ends', async () => {
  await renderScreen(<RestSheet {...base} endsAt={Date.now() - 1} vibrate={false} />);
  expect(base.onDone).toHaveBeenCalled();
  expect(buzz).not.toHaveBeenCalled();
});

it('store remembers and forgets per-exercise rest', () => {
  const d = new Map<string, string>();
  const s = createAppStore({ getItem: (k) => d.get(k) ?? null, setItem: (k, v) => void d.set(k, v), removeItem: (k) => void d.delete(k) });
  s.getState().setExerciseRest('back_squat', 150);
  s.getState().setExerciseRest('bench_press', 120);
  s.getState().setExerciseRest('back_squat', null);
  expect(s.getState().settings.restSec).toEqual({ bench_press: 120 });
  s.getState().setRestAlert('vibrate');
  expect(s.getState().settings.restAlert).toBe('vibrate');
});
