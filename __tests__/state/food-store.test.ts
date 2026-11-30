import { createAppStore } from '@/state/store';
import { FOODS } from '@/domain/foods';
import type { StateStorage } from 'zustand/middleware';

const mem = (): StateStorage => { const d = new Map<string, string>(); return { getItem: (k) => d.get(k) ?? null, setItem: (k, v) => void d.set(k, v), removeItem: (k) => void d.delete(k) }; };
const egg = FOODS.find((f) => f.id === 't-egg-boiled')!;

it('logs, edits and deletes entries, newest first', () => {
  const s = createAppStore(mem());
  s.getState().logFood(egg, 100, 1);
  s.getState().logFood({ name: 'Shake', protein: 40, kcal: 200 }, undefined, 2);
  const [shake, eggs] = s.getState().food.entries;
  expect(shake.name).toBe('Shake');
  expect(eggs.protein).toBe(12.6);
  s.getState().editEntry(eggs.id, 200);
  expect(s.getState().food.entries[1]).toMatchObject({ grams: 200, protein: 25.2, kcal: 310 });
  s.getState().deleteEntry(shake.id);
  expect(s.getState().food.entries).toHaveLength(1);
});
it('saveFood adds custom foods and replaces a cached product with the same barcode', () => {
  const s = createAppStore(mem());
  const a = s.getState().saveFood({ name: 'Bar', per100: { protein: 30, kcal: 380 }, barcode: '600', source: 'off' });
  const b = s.getState().saveFood({ name: 'Bar v2', per100: { protein: 31, kcal: 390 }, barcode: '600', source: 'custom' });
  expect(b.id).toBe(a.id);
  expect(s.getState().food.foods).toEqual([b]);
});
it('recipes: save, log a portion, delete', () => {
  const s = createAppStore(mem());
  const r = s.getState().saveRecipe({ name: 'Eggs', ingredients: [{ foodId: egg.id, grams: 200 }], steps: [], portions: 2 }, 0);
  s.getState().logRecipePortion(r.id, 1, 9);
  expect(s.getState().food.entries[0]).toMatchObject({ recipeId: r.id, name: 'Eggs', protein: 12.6, kcal: 155, at: 9 });
  s.getState().saveRecipe({ ...r, name: 'Eggs!' }, 0);
  expect(s.getState().food.recipes).toHaveLength(1);
  s.getState().deleteRecipe(r.id);
  expect(s.getState().food.recipes).toEqual([]);
});
it('setFoodTargets stores overrides; clearing goes back to auto', () => {
  const s = createAppStore(mem());
  s.getState().setFoodTargets({ protein: 180 });
  expect(s.getState().food.targets).toEqual({ protein: 180 });
  s.getState().setFoodTargets({});
  expect(s.getState().food.targets).toEqual({});
});

it('editing grams recomputes from the food, not from rounded numbers', () => {
  const s = createAppStore(mem());
  const chicken = FOODS.find((f) => f.id === 't-chicken-breast-raw')!;
  s.getState().logFood(chicken, 1, 1);
  s.getState().editEntry(s.getState().food.entries[0].id, 200);
  expect(s.getState().food.entries[0]).toMatchObject({ grams: 200, protein: 46, kcal: 240 });
});
