import {
  displayWeight, inputWeightToKg, kgToLb, newId, parseDecimal,
} from '@/domain/units';

describe('parseDecimal', () => {
  it('accepts a comma decimal', () => expect(parseDecimal('62,5')).toBe(62.5));
  it('accepts a dot decimal', () => expect(parseDecimal('62.5')).toBe(62.5));
  it('trims whitespace', () => expect(parseDecimal(' 40 ')).toBe(40));
  it('returns null for empty', () => expect(parseDecimal('')).toBeNull());
  it('returns null for text', () => expect(parseDecimal('abc')).toBeNull());
  it('returns null for partial junk', () => expect(parseDecimal('12abc')).toBeNull());
  it('returns null for negatives', () => expect(parseDecimal('-5')).toBeNull());
  it('returns null for non-finite', () => expect(parseDecimal('1e400')).toBeNull());
});

describe('weights', () => {
  it('displays imperial with one decimal', () => expect(displayWeight(100, 'imperial')).toBe('220.5 lb'));
  it('drops trailing .0 in metric', () => expect(displayWeight(60, 'metric')).toBe('60 kg'));
  it('keeps a real decimal in metric', () => expect(displayWeight(62.5, 'metric')).toBe('62.5 kg'));
  it('round-trips kg -> lb -> kg exactly', () => {
    expect(Math.abs(inputWeightToKg(kgToLb(82.5), 'imperial') - 82.5)).toBeLessThan(1e-9);
  });
  it('metric input is unchanged', () => expect(inputWeightToKg(70, 'metric')).toBe(70));
});

it('newId returns distinct ids', () => {
  const ids = new Set(Array.from({ length: 1000 }, () => newId()));
  expect(ids.size).toBe(1000);
});
