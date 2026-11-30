import type { Food } from './types';

/** Open Food Facts lookups. The only data sent is the barcode number. */
export type Draft = { name?: string; barcode: string; protein?: number; kcal?: number; servingG?: number };
export type Lookup =
  | { kind: 'found'; food: Omit<Food, 'id'> }
  | { kind: 'partial'; draft: Draft }
  | { kind: 'not-found' }
  | { kind: 'offline' };

const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) && +v >= 0 ? +v : undefined);

export function parseOffProduct(json: unknown, barcode: string): Lookup {
  const j = json as { status?: number; product?: { product_name?: string; brands?: string; serving_quantity?: unknown; nutriments?: Record<string, unknown> } };
  if (j?.status !== 1 || !j.product) return { kind: 'not-found' };
  const p = j.product;
  const nu = p.nutriments ?? {};
  const brand = p.brands?.split(',')[0]?.trim();
  const name = p.product_name?.trim() ? `${p.product_name.trim()}${brand ? ` (${brand})` : ''}` : undefined;
  const protein = n(nu.proteins_100g);
  const kj = n(nu.energy_100g);
  const kcal = n(nu['energy-kcal_100g']) ?? (kj !== undefined ? Math.round(kj / 4.184) : undefined);
  const servingG = n(p.serving_quantity) || undefined;
  if (!name || protein === undefined || kcal === undefined) {
    const draft: Draft = { barcode };
    if (name) draft.name = name;
    if (protein !== undefined) draft.protein = protein;
    if (kcal !== undefined) draft.kcal = kcal;
    if (servingG) draft.servingG = servingG;
    return { kind: 'partial', draft };
  }
  const carbs = n(nu.carbohydrates_100g);
  const fat = n(nu.fat_100g);
  return { kind: 'found', food: {
    name, barcode, source: 'off',
    ...(servingG ? { servingG, servingName: `${servingG} g serving` } : {}),
    per100: { protein, kcal, ...(carbs !== undefined ? { carbs } : {}), ...(fat !== undefined ? { fat } : {}) },
  } };
}

type Fetch = (url: string, init: { signal: AbortSignal; headers: Record<string, string> }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export async function lookupBarcode(code: string, fetchFn: Fetch, timeoutMs = 8000): Promise<Lookup> {
  if (!/^\d{8,14}$/.test(code)) return { kind: 'not-found' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchFn(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,brands,nutriments,serving_quantity`,
      { signal: ctrl.signal, headers: { 'User-Agent': 'GymBuddy/1.5 (Android app)' } },
    );
    if (res.status === 404) return { kind: 'not-found' };
    if (!res.ok) return { kind: 'offline' };
    return parseOffProduct(await res.json(), code);
  } catch {
    return { kind: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
