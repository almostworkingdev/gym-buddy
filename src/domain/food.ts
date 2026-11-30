import { FOODS } from './foods';
import type { Food, FoodEntry, Recipe } from './types';

export interface Macros { protein: number; kcal: number }

const r1 = (n: number) => Math.round(n * 10) / 10;
const macros = (protein: number, kcal: number): Macros => ({ protein: r1(protein), kcal: Math.round(kcal) });

export function entryFor(food: Food, grams: number, at: number): Omit<FoodEntry, 'id'> {
  return { at, foodId: food.id, name: food.name, grams, ...macros(food.per100.protein * grams / 100, food.per100.kcal * grams / 100) };
}

export function findFood(id: string, own: Food[]): Food | undefined {
  return own.find((f) => f.id === id) ?? FOODS.find((f) => f.id === id);
}

export function recipeTotals(r: Pick<Recipe, 'ingredients' | 'portions'>, own: Food[]) {
  let protein = 0, kcal = 0;
  const missing: string[] = [];
  for (const i of r.ingredients) {
    const f = findFood(i.foodId, own);
    if (!f) { missing.push(i.foodId); continue; }
    protein += f.per100.protein * i.grams / 100;
    kcal += f.per100.kcal * i.grams / 100;
  }
  const n = Math.max(1, r.portions);
  return { total: macros(protein, kcal), perPortion: macros(protein / n, kcal / n), missing };
}

export function dayTotals(entries: FoodEntry[], day: Date): Macros {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
  const today = entries.filter((e) => e.at >= start && e.at < end);
  return macros(today.reduce((s, e) => s + e.protein, 0), today.reduce((s, e) => s + e.kcal, 0));
}
