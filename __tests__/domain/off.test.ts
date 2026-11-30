import { lookupBarcode, parseOffProduct } from '@/domain/off';

const full = { status: 1, product: { product_name: 'Lean Biltong', brands: 'Acme', serving_quantity: 30, nutriments: { proteins_100g: 52, 'energy-kcal_100g': 310, carbohydrates_100g: 3, fat_100g: 8 } } };

it('parses a full product', () => {
  expect(parseOffProduct(full, '6001234567890')).toEqual({ kind: 'found', food: {
    name: 'Lean Biltong (Acme)', barcode: '6001234567890', source: 'off', servingG: 30, servingName: '30 g serving',
    per100: { protein: 52, kcal: 310, carbs: 3, fat: 8 },
  } });
});
it('works out kcal from kJ when kcal is missing', () => {
  const r = parseOffProduct({ status: 1, product: { product_name: 'X', nutriments: { proteins_100g: 10, energy_100g: 1000 } } }, '1');
  expect(r).toMatchObject({ kind: 'found', food: { per100: { protein: 10, kcal: 239 } } });
});
it('missing protein → partial (never a made-up 0)', () => {
  expect(parseOffProduct({ status: 1, product: { product_name: 'Y', nutriments: { 'energy-kcal_100g': 100 } } }, '2'))
    .toEqual({ kind: 'partial', draft: { name: 'Y', barcode: '2', kcal: 100 } });
});
it('status 0 → not found', () => {
  expect(parseOffProduct({ status: 0 }, '3')).toEqual({ kind: 'not-found' });
});
it('lookupBarcode: bad code, 404, network error, timeout', async () => {
  expect(await lookupBarcode('abc', jest.fn())).toEqual({ kind: 'not-found' });
  const f404 = jest.fn(async (_url: string) => ({ ok: false, status: 404, json: async () => ({ status: 0 }) }));
  expect(await lookupBarcode('6001234567890', f404 as never)).toEqual({ kind: 'not-found' });
  expect(f404.mock.calls[0][0]).toMatch(/^https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\/6001234567890\.json/);
  expect(await lookupBarcode('6001234567890', (async () => { throw new Error('net'); }) as never)).toEqual({ kind: 'offline' });
  const hang = ((_: string, o: { signal: AbortSignal }) => new Promise((_r, rej) => o.signal.addEventListener('abort', () => rej(new Error('abort'))))) as never;
  expect(await lookupBarcode('6001234567890', hang, 10)).toEqual({ kind: 'offline' });
  const ok = jest.fn(async () => ({ ok: true, status: 200, json: async () => full }));
  expect(await lookupBarcode('6001234567890', ok as never)).toMatchObject({ kind: 'found' });
});
