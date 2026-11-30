import { captionToDraft, fetchTikTokCaption, parseCaption } from '@/domain/caption';

const LINES = `High protein chicken burrito bowl 🌯🔥 only 520 cals!
Ingredients:
• 200g chicken breast
- 1 cup cooked white rice
2 eggs
1/2 avocado
1 tbsp olive oil
Chicken thigh 300 g
1.5kg beef mince
Salt and pepper to taste
Method:
1. Season and cook the chicken
2. Add the rice and eggs
Macros per serving: 45g protein, 520 kcal
#gymtok #highprotein #mealprep @someone`;

it('reads amounts in many formats, steps, and drops hashtags/macros', () => {
  const r = parseCaption(LINES);
  expect(r.title).toBe('High protein chicken burrito bowl 🌯🔥 only 520 cals!');
  expect(r.ingredients).toEqual([
    { line: '200g chicken breast', name: 'chicken breast', grams: 200 },
    { line: '1 cup cooked white rice', name: 'cooked white rice', grams: 240 },
    { line: '2 eggs', name: 'eggs', count: 2 },
    { line: '1/2 avocado', name: 'avocado', count: 0.5 },
    { line: '1 tbsp olive oil', name: 'olive oil', grams: 15 },
    { line: 'Chicken thigh 300 g', name: 'Chicken thigh', grams: 300 },
    { line: '1.5kg beef mince', name: 'beef mince', grams: 1500 },
  ]);
  expect(r.steps).toEqual(['Season and cook the chicken', 'Add the rice and eggs']);
});

it('reads a one-line caption with commas', () => {
  const r = parseCaption('Easy protein oats! 50g oats, 30g whey protein, 250ml milk, 1 banana #breakfast');
  expect(r.ingredients.map((i) => [i.name, i.grams ?? i.count])).toEqual([['oats', 50], ['whey protein', 30], ['milk', 250], ['banana', 1]]);
});

it('caption without a recipe → no ingredients', () => {
  const r = parseCaption('This changed my life 😭 recipe in my bio #foodtok');
  expect(r.ingredients).toEqual([]);
  expect(r.title).toBe('This changed my life 😭 recipe in my bio');
});

it('captionToDraft matches foods and turns counts into grams', () => {
  const d = captionToDraft(parseCaption(LINES), []);
  const byLine = Object.fromEntries(d.ingredients.map((i) => [i.line, i]));
  expect(byLine['200g chicken breast']).toMatchObject({ foodId: expect.stringMatching(/^t-chicken-breast/), grams: 200 });
  expect(byLine['2 eggs']).toMatchObject({ foodId: expect.stringMatching(/^t-egg/), grams: 100 });
  expect(byLine['1/2 avocado']).toMatchObject({ foodId: 't-avocado', grams: 50 });
  expect(byLine['1 cup cooked white rice']).toMatchObject({ foodId: 't-white-rice-cooked' });
  expect(d.unmatched).toEqual([]);
  expect(captionToDraft(parseCaption('100g unicornium dust'), []).unmatched).toEqual(['100g unicornium dust']);
});

it('fetchTikTokCaption uses oEmbed and refuses non-TikTok links', async () => {
  const f = jest.fn(async (_u: string) => ({ ok: true, json: async () => ({ title: 'cap', author_name: 'chef' }) }));
  expect(await fetchTikTokCaption('https://www.tiktok.com/@chef/video/123', f as never)).toEqual({ caption: 'cap', author: 'chef' });
  expect(f.mock.calls[0][0]).toBe('https://www.tiktok.com/oembed?url=https%3A%2F%2Fwww.tiktok.com%2F%40chef%2Fvideo%2F123');
  await expect(fetchTikTokCaption('https://evil.com/x', f as never)).rejects.toThrow('not-tiktok');
  await expect(fetchTikTokCaption('https://vm.tiktok.com/ZM123/', (async () => ({ ok: false, json: async () => ({}) })) as never)).rejects.toThrow('fetch-failed');
});

it('review fixes: bare grams, decimal commas, zero/odd amounts, long whitespace', () => {
  expect(parseCaption('200 chicken breast').ingredients[0]).toMatchObject({ grams: 200 });
  expect(parseCaption('1,5kg chicken').ingredients[0]).toMatchObject({ name: 'chicken', grams: 1500 });
  expect(parseCaption('1/0 cup rice\n0 eggs').ingredients).toEqual([]);
  const t = Date.now();
  parseCaption(`chicken${' '.repeat(5000)}x\n${'a'.repeat(5000)} 2 g`);
  expect(Date.now() - t).toBeLessThan(500);
});
