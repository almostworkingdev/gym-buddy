import type { Units } from './types';

const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;
const KM_PER_MI = 1.609344;

/** Parses user-typed numbers. Accepts "," or "." as decimal separator; null for anything else. */
export function parseDecimal(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$|^\d*\.\d+$|^\d+(\.\d*)?e\d+$/i.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export const kgToLb = (kg: number) => kg / KG_PER_LB;
export const lbToKg = (lb: number) => lb * KG_PER_LB;
export const cmToIn = (cm: number) => cm / CM_PER_IN;
export const inToCm = (inch: number) => inch * CM_PER_IN;
export const kmToMi = (km: number) => km / KM_PER_MI;
export const miToKm = (mi: number) => mi * KM_PER_MI;

/** Rounds to at most one decimal and drops a trailing ".0". */
export function fmt1(n: number): string {
  return String(Math.round(n * 10) / 10);
}

export function displayWeight(kg: number, units: Units): string {
  return units === 'imperial' ? `${fmt1(kgToLb(kg))} lb` : `${fmt1(kg)} kg`;
}

export function inputWeightToKg(value: number, units: Units): number {
  return units === 'imperial' ? lbToKg(value) : value;
}

let counter = 0;
export function newId(): string {
  counter = (counter + 1) % 1_000_000;
  return `${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
