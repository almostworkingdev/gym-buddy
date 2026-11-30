import { FOODS, searchFoods } from '@/domain/foods';
import type { Food } from '@/domain/types';

it('has a big table with unique ids', () => {
  expect(FOODS.length).toBeGreaterThanOrEqual(250);
  expect(new Set(FOODS.map((f) => f.id)).size).toBe(FOODS.length);
});
it('includes SA staples', () => {
  for (const q of ['biltong', 'pap', 'boerewors', 'chakalaka', 'rusk', 'droewors', 'vetkoek', 'samp']) {
    expect(searchFoods(q, []).length).toBeGreaterThan(0);
  }
});
it('energy roughly matches 4P + 4C + 9F', () => {
  for (const f of FOODS) {
    const { protein, kcal, carbs = 0, fat = 0 } = f.per100;
    const est = 4 * protein + 4 * carbs + 9 * fat;
    expect([f.name, Math.abs(est - kcal) <= Math.max(0.2 * kcal, 15)]).toEqual([f.name, true]);
  }
});
it('search: word-prefix, custom first, then names starting with the query', () => {
  const mine: Food = { id: 'c1', name: 'Mom chicken curry', per100: { protein: 12, kcal: 150 }, source: 'custom' };
  const r = searchFoods('chick', [mine]);
  expect(r[0].id).toBe('c1');
  expect(r[1].name.toLowerCase().startsWith('chick')).toBe(true);
  expect(searchFoods('chicken breast', []).every((f) => /chicken/i.test(f.name) && /breast/i.test(f.name))).toBe(true);
  expect(searchFoods('zzzz', [])).toEqual([]);
  expect(searchFoods('  ', [mine])).toEqual([]);
});
