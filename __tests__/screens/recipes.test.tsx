/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => mockParams }));

import { router } from 'expo-router';
import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { RecipeEditScreen } from '@/features/food/RecipeEditScreen';
import { RecipeScreen } from '@/features/food/RecipeScreen';
import { RecipesScreen } from '@/features/food/RecipesScreen';

beforeEach(() => { mockParams = {}; jest.clearAllMocks(); useAppStore.getState().replaceAll({ ...emptyAppData }); });

it('builds a recipe from search and saves it', async () => {
  mockParams = { name: 'Chicken rice bowl', link: 'https://www.tiktok.com/@x/video/1' };
  await renderScreen(<RecipeEditScreen />);
  await fireEvent.changeText(screen.getByLabelText('Find an ingredient'), 'chicken breast raw');
  await fireEvent.press(screen.getByRole('button', { name: /Chicken breast, raw/ }));
  await fireEvent.changeText(screen.getByLabelText('Grams of Chicken breast, raw'), '400');
  await fireEvent.changeText(screen.getByLabelText('Find an ingredient'), 'white rice');
  await fireEvent.press(screen.getByRole('button', { name: /White rice, cooked/ }));
  await fireEvent.changeText(screen.getByLabelText('Grams of White rice, cooked'), '360');
  await fireEvent.changeText(screen.getByLabelText('Portions'), '4');
  await fireEvent.changeText(screen.getByLabelText('Steps (one per line)'), 'Cook chicken\nServe on rice');
  expect(screen.getByText(/25.4 g protein · 237 kcal per portion/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Save recipe' }));
  const r = useAppStore.getState().food.recipes[0];
  expect(r).toMatchObject({ name: 'Chicken rice bowl', portions: 4, steps: ['Cook chicken', 'Serve on rice'], link: 'https://www.tiktok.com/@x/video/1' });
  expect(r.ingredients).toHaveLength(2);
  expect(router.replace).toHaveBeenCalledWith(`/recipes/${r.id}`);
});

it('recipe page logs a portion, opens the video and lists in the box', async () => {
  const r = useAppStore.getState().saveRecipe({ name: 'Eggs', ingredients: [{ foodId: 't-egg-boiled', grams: 200 }], steps: ['Boil'], portions: 2, link: 'https://www.tiktok.com/@x/video/2' }, 0);
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  mockParams = { id: r.id };
  await renderScreen(<RecipeScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Ate a portion' }));
  expect(useAppStore.getState().food.entries[0]).toMatchObject({ name: 'Eggs', protein: 12.6 });
  await fireEvent.press(screen.getByRole('button', { name: 'Open video' }));
  expect(open).toHaveBeenCalledWith('https://www.tiktok.com/@x/video/2');

  await renderScreen(<RecipesScreen />);
  expect(screen.getByRole('button', { name: /Eggs, 12.6 g protein per portion/ })).toBeTruthy();
});

it('imports a TikTok caption into the builder for review', async () => {
  const { ImportRecipeScreen } = jest.requireActual('@/features/food/ImportRecipeScreen');
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ title: 'Protein oats 🔥 50g oats, 30g whey protein, 100g unicornium #gymtok' }) } as Response);
  await renderScreen(<ImportRecipeScreen />);
  await fireEvent.changeText(screen.getByLabelText('TikTok link'), 'https://www.tiktok.com/@chef/video/9');
  await fireEvent.press(screen.getByRole('button', { name: 'Read recipe' }));
  const call = (router.replace as jest.Mock).mock.calls[0][0];
  expect(call.pathname).toBe('/recipes/edit');
  expect(call.params).toMatchObject({ name: 'Protein oats 🔥', link: 'https://www.tiktok.com/@chef/video/9' });

  mockParams = call.params;
  await renderScreen(<RecipeEditScreen />);
  expect(screen.getByText('• 100g unicornium')).toBeTruthy();
  expect(screen.getByText('Caption: “50g oats”')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Save recipe' }));
  expect(useAppStore.getState().food.recipes[0]).toMatchObject({ name: 'Protein oats 🔥', caption: expect.stringContaining('50g oats'), link: 'https://www.tiktok.com/@chef/video/9' });
  expect(useAppStore.getState().food.recipes[0].ingredients).toHaveLength(2);
});

it('a bad link shows a friendly error', async () => {
  const { ImportRecipeScreen } = jest.requireActual('@/features/food/ImportRecipeScreen');
  await renderScreen(<ImportRecipeScreen />);
  await fireEvent.changeText(screen.getByLabelText('TikTok link'), 'https://example.com/x');
  await fireEvent.press(screen.getByRole('button', { name: 'Read recipe' }));
  expect(screen.getByText(/doesn’t look like a TikTok link/)).toBeTruthy();
});
