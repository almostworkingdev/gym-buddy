import { dayTotals, entryFor, recipeTotals } from '@/domain/food';
import { FOODS } from '@/domain/foods';
import type { Food, FoodEntry, Recipe } from '@/domain/types';

const chicken = FOODS.find((f) => f.id === 't-chicken-breast-raw')!;
const rice = FOODS.find((f) => f.id === 't-white-rice-cooked')!;

it('entryFor scales per-100 g values', () => {
  const e = entryFor(chicken, 200, 5);
  expect(e).toMatchObject({ foodId: chicken.id, name: chicken.name, grams: 200, protein: 46, kcal: 240, at: 5 });
});
it('recipeTotals sums ingredients and splits per portion; unknown foods count as missing', () => {
  const r: Recipe = { id: 'r', name: 'Bowl', ingredients: [{ foodId: chicken.id, grams: 400 }, { foodId: rice.id, grams: 360 }, { foodId: 'gone', grams: 50 }], steps: [], portions: 4, createdAt: 0 };
  const t = recipeTotals(r, []);
  expect(t.total).toEqual({ protein: 101.7, kcal: 948 });
  expect(t.perPortion).toEqual({ protein: 25.4, kcal: 237 });
  expect(t.missing).toEqual(['gone']);
});
it('recipeTotals finds own foods and never divides by zero portions', () => {
  const mine: Food = { id: 'c1', name: 'Mine', per100: { protein: 10, kcal: 100 }, source: 'custom' };
  const t = recipeTotals({ ingredients: [{ foodId: 'c1', grams: 100 }], portions: 0 }, [mine]);
  expect(t.perPortion).toEqual({ protein: 10, kcal: 100 });
});
it('dayTotals only counts the local day', () => {
  const day = new Date(2026, 10, 30, 12);
  const e = (at: Date, protein: number, kcal: number): FoodEntry => ({ id: String(+at), at: +at, name: 'x', protein, kcal });
  const entries = [e(new Date(2026, 10, 30, 0, 5), 30, 300), e(new Date(2026, 10, 30, 23, 50), 20, 200), e(new Date(2026, 10, 29, 23, 59), 99, 999)];
  expect(dayTotals(entries, day)).toEqual({ protein: 50, kcal: 500 });
});
