import { cmToIn, inToCm, kgToLb, lbToKg, kmToMi, miToKm } from '@/domain/units';
import type { Units } from '@/domain/types';

const fmt2 = (n: number) => String(Math.round(n * 100) / 100);

export function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

export function minutes(ms: number): string {
  const m = Math.round(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}

export function shortDate(epoch: number): string {
  return new Date(epoch).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function greeting(d: Date): string {
  const h = d.getHours();
  return h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
}

/** Converts canonical values to the user's display unit and back. */
export const unitsFor = (u: Units) => ({
  weight: u === 'imperial' ? 'lb' : 'kg',
  length: u === 'imperial' ? 'in' : 'cm',
  distance: u === 'imperial' ? 'mi' : 'km',
  weightStep: u === 'imperial' ? 5 : 2.5,
  toWeight: (kg: number | null) => (kg === null ? null : u === 'imperial' ? kgToLb(kg) : kg),
  fromWeight: (v: number | null) => (v === null ? null : u === 'imperial' ? lbToKg(v) : v),
  toLength: (cm: number | null) => (cm === null ? null : u === 'imperial' ? cmToIn(cm) : cm),
  fromLength: (v: number | null) => (v === null ? null : u === 'imperial' ? inToCm(v) : v),
  toDistance: (km: number | null) => (km === null ? null : u === 'imperial' ? kmToMi(km) : km),
  fromDistance: (v: number | null) => (v === null ? null : u === 'imperial' ? miToKm(v) : v),
  volume: (kg: number) => `${Math.round(u === 'imperial' ? kgToLb(kg) : kg).toLocaleString()} ${u === 'imperial' ? 'lb' : 'kg'}`,
  weightText: (kg: number) => `${fmt2(u === 'imperial' ? kgToLb(kg) : kg)} ${u === 'imperial' ? 'lb' : 'kg'}`,
});
