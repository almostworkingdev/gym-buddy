import { parseBackup, serializeBackup } from '@/domain/backup';
import { withDefaults } from '@/domain/migrate';
import { emptyAppData } from '@/domain/types';

it('older data gets empty food data', () => {
  const { food: _f, ...old } = emptyAppData;
  expect(withDefaults(old as never).food).toEqual({ entries: [], foods: [], recipes: [] });
});

it('food data round-trips through a backup', () => {
  const data = withDefaults({
    ...emptyAppData,
    food: {
      entries: [{ id: 'e1', at: 5, foodId: 'egg', name: 'Egg', grams: 100, protein: 12.6, kcal: 143 }],
      foods: [{ id: 'c1', name: 'Mom’s lasagne', per100: { protein: 9, kcal: 160 }, source: 'custom', barcode: '6001234567890' }],
      recipes: [{ id: 'r1', name: 'Protein oats', ingredients: [{ foodId: 'oats', grams: 60 }], steps: ['Mix'], portions: 1, link: 'https://www.tiktok.com/@x/video/1', createdAt: 1 }],
      targets: { protein: 160 },
    },
  });
  expect(parseBackup(serializeBackup(data, new Date()))).toEqual({ ok: true, data });
});

it('rejects a food entry without protein', () => {
  const bad = { ...emptyAppData, food: { entries: [{ id: 'e', at: 1, name: 'x', kcal: 1 }], foods: [], recipes: [] } };
  expect(parseBackup(JSON.stringify({ kind: 'gym-buddy-backup', version: 1, exportedAt: '', data: bad }))).toEqual({ ok: false, reason: 'invalid' });
});
