import type { Units } from './types';

/** Which plates to load on each side of a barbell. Weights are in the user's units (kg or lb). */
const SETS = {
  metric: { bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25], unit: 'kg' },
  imperial: { bar: 45, plates: [45, 35, 25, 10, 5, 2.5], unit: 'lb' },
} as const;

export function platesPerSide(total: number, units: Units): { bar: number; perSide: number[]; leftover: number } | null {
  const { bar, plates } = SETS[units];
  if (total < bar) return null;
  let side = (total - bar) / 2;
  const perSide: number[] = [];
  for (const p of plates) while (side >= p - 1e-9) { perSide.push(p); side -= p; }
  return { bar, perSide, leftover: Math.round(side * 2 * 100) / 100 };
}

export function platesText(total: number, units: Units): string {
  const { bar, unit } = SETS[units];
  const r = platesPerSide(total, units);
  if (!r) return `Lighter than the bar (${bar} ${unit})`;
  if (!r.perSide.length && !r.leftover) return `Just the bar (${bar} ${unit})`;
  const over = r.leftover ? ` (${r.leftover} ${unit} over: round to ${total - r.leftover})` : '';
  return `Each side: ${r.perSide.join(' + ')} · bar ${bar} ${unit}${over}`;
}
