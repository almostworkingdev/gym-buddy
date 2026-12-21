/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => mockParams }));

import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { FoodScreen } from '@/features/food/FoodScreen';

const profile = { name: 'J', dob: '1999-01-01', sex: 'male' as const, heightCm: 178, weightKg: 84, experience: 'beginner' as const, injuries: [], build: 'muscle' as const, measuringEnabled: false };
beforeEach(() => { mockParams = {}; useAppStore.getState().replaceAll({ ...emptyAppData }); useAppStore.getState().completeOnboarding(profile); });

it('shows the protein target and logs a food from search', async () => {
  await renderScreen(<FoodScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Log food' }));
  expect(screen.getByLabelText(/0 of 150 g protein/)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Search foods'), 'egg boil');
  await fireEvent.press(screen.getByRole('button', { name: /Egg, boiled/ }));
  await fireEvent.press(screen.getByLabelText('2 × 1 large egg'));
  await fireEvent.press(screen.getByRole('button', { name: 'Add to today' }));
  expect(useAppStore.getState().food.entries[0]).toMatchObject({ name: 'Egg, boiled', grams: 100, protein: 12.6 });
  expect(screen.getByLabelText(/12.6 of 150 g protein/)).toBeTruthy();
});

it('quick add and delete', async () => {
  await renderScreen(<FoodScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Log food' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Open quick add' }));
  await fireEvent.changeText(screen.getByLabelText('Quick add protein (g)'), '40');
  await fireEvent.changeText(screen.getByLabelText('Quick add calories'), '200');
  await fireEvent.press(screen.getByRole('button', { name: 'Quick add' }));
  expect(screen.getByLabelText(/40 of 150 g protein/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /Delete Quick add/ }));
  expect(useAppStore.getState().food.entries).toEqual([]);
});

it('no search match offers to save your own food', async () => {
  await renderScreen(<FoodScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Log food' }));
  await fireEvent.changeText(screen.getByLabelText('Search foods'), 'Gran bars');
  await fireEvent.press(screen.getByRole('button', { name: /Save “Gran bars” as your own food/ }));
  await fireEvent.changeText(screen.getByLabelText('Protein per 100 g'), '20');
  await fireEvent.changeText(screen.getByLabelText('Calories per 100 g'), '400');
  await fireEvent.press(screen.getByRole('button', { name: 'Save food' }));
  expect(useAppStore.getState().food.foods[0]).toMatchObject({ name: 'Gran bars', per100: { protein: 20, kcal: 400 }, source: 'custom' });
  expect(screen.getByRole('button', { name: /Gran bars, 20 g protein/ })).toBeTruthy();
});

it('profile can override the protein target and go back to automatic', async () => {
  const { SettingsScreen } = jest.requireActual('@/features/profile/SettingsScreen');
  await renderScreen(<SettingsScreen />);
  await fireEvent.changeText(screen.getByLabelText('Daily protein target'), '180');
  expect(useAppStore.getState().food.targets).toEqual({ protein: 180 });
  await fireEvent.press(screen.getByRole('button', { name: 'Use automatic targets' }));
  expect(useAppStore.getState().food.targets).toEqual({});
});

it('home shows protein progress', async () => {
  const { HomeScreen } = jest.requireActual('@/features/home/HomeScreen');
  useAppStore.getState().logFood({ name: 'Shake', protein: 40, kcal: 200 });
  await renderScreen(<HomeScreen />);
  expect(screen.getByLabelText('Protein today: 40 of 150 grams. Open food')).toBeTruthy();
});

it('opens a food handed over by the scanner', async () => {
  const f = useAppStore.getState().saveFood({ name: 'Scanned bar', per100: { protein: 30, kcal: 380 }, servingG: 45, servingName: '1 bar', barcode: '1', source: 'off' });
  mockParams = { pick: f.id };
  await renderScreen(<FoodScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Add to today' }));
  expect(useAppStore.getState().food.entries[0]).toMatchObject({ name: 'Scanned bar', grams: 45, protein: 13.5 });
});

it('re-scanning the same food opens it again', async () => {
  const f = useAppStore.getState().saveFood({ name: 'Scanned bar', per100: { protein: 30, kcal: 380 }, barcode: '1', source: 'off' });
  mockParams = { pick: f.id, at: '1' };
  const r = await renderScreen(<FoodScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  mockParams = { pick: f.id, at: '2' };
  await r.rerender(<FoodScreen />);
  expect(screen.getByRole('button', { name: 'Add to today' })).toBeTruthy();
});

it('Food has one white Log food button that opens the search', async () => {
  const { StyleSheet } = jest.requireActual('react-native');
  const { darkTheme } = jest.requireActual('@/ui/theme');
  await renderScreen(<FoodScreen />);
  const white = screen.getAllByRole('button').filter((b) => StyleSheet.flatten(b.props.style)?.backgroundColor === darkTheme.color.text);
  expect(white.map((b) => b.props.accessibilityLabel)).toEqual(['Log food']);
  expect(screen.queryByLabelText('Search foods')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Log food' }));
  expect(screen.getByLabelText('Search foods')).toBeTruthy();
});
