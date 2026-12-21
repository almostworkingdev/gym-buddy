import { platesPerSide, platesText } from '@/domain/plates';

it('kg: bar + plates per side, biggest first', () => {
  expect(platesPerSide(100, 'metric')).toEqual({ bar: 20, perSide: [25, 15], leftover: 0 });
  expect(platesPerSide(62.5, 'metric')).toEqual({ bar: 20, perSide: [20, 1.25], leftover: 0 });
  expect(platesPerSide(20, 'metric')).toEqual({ bar: 20, perSide: [], leftover: 0 });
});
it('lb: 45 lb bar and lb plates', () => {
  expect(platesPerSide(225, 'imperial')).toEqual({ bar: 45, perSide: [45, 45], leftover: 0 });
  expect(platesPerSide(185, 'imperial')).toEqual({ bar: 45, perSide: [45, 25], leftover: 0 });
});
it('can’t be made exactly → says what is left over; lighter than the bar → null', () => {
  expect(platesPerSide(101, 'metric')).toEqual({ bar: 20, perSide: [25, 15], leftover: 1 });
  expect(platesPerSide(15, 'metric')).toBeNull();
});
it('reads well', () => {
  expect(platesText(100, 'metric')).toBe('Each side: 25 + 15 · bar 20 kg');
  expect(platesText(20, 'metric')).toBe('Just the bar (20 kg)');
  expect(platesText(101, 'metric')).toBe('Each side: 25 + 15 · bar 20 kg (1 kg over: round to 100)');
  expect(platesText(10, 'metric')).toBe('Lighter than the bar (20 kg)');
});
