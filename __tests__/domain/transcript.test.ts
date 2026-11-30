import { captionToDraft, dedupeLines, parseCaption, transcriptToLines } from '@/domain/caption';

it('turns spoken numbers into digits and splits sentences', () => {
  const t = 'So first take two hundred grams of chicken breast, then add half a cup of rice and two eggs. Cook it for ten minutes and add a tablespoon of olive oil.';
  const lines = transcriptToLines(t);
  expect(lines).toContain('200 grams of chicken breast');
  expect(lines).toContain('1/2 cup of rice');
  expect(lines).toContain('2 eggs');
  expect(lines).toContain('1 tablespoon of olive oil');
  const names = parseCaption(lines.join('\n')).ingredients.map((i) => [i.name, i.grams ?? i.count]);
  expect(names).toEqual(expect.arrayContaining([['chicken breast', 200], ['rice', 120], ['eggs', 2], ['olive oil', 15]]));
});

it('handles "one and a half", "a couple of", digits already written', () => {
  expect(transcriptToLines('one and a half kilos of beef mince')).toEqual(['1.5 kilos of beef mince']);
  expect(transcriptToLines('a couple of bananas')).toEqual(['2 bananas']);
  expect(transcriptToLines('then 250g greek yoghurt')).toEqual(['250g greek yoghurt']);
});

it('dedupeLines drops repeated on-screen text from video frames', () => {
  expect(dedupeLines(['200g chicken', '200g chicken ', '200G Chicken', '', '1 cup rice', '1 cup rice'])).toEqual(['200g chicken', '1 cup rice']);
});

it('spoken units: kilos, grams, mils', () => {
  const d = captionToDraft(parseCaption(transcriptToLines('add 500 mils of milk and a kilo of chicken thighs').join('\n')), []);
  expect(d.ingredients.map((i) => i.grams)).toEqual([500, 1000]);
});
