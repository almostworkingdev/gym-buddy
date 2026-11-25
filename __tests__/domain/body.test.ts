import { ageOn, bmi, bmiCategory, isAdult, suggestBuild, BUILDS } from '@/domain/body';

describe('age gate', () => {
  it('is false the day before an 18th birthday', () =>
    expect(isAdult('2008-11-26', new Date('2026-11-25'))).toBe(false));
  it('is true on the 18th birthday', () =>
    expect(isAdult('2008-11-25', new Date('2026-11-25'))).toBe(true));
  it('computes age', () => expect(ageOn('1999-06-15', new Date('2026-11-25'))).toBe(27));
  it('rejects malformed dates', () => expect(isAdult('not-a-date', new Date('2026-11-25'))).toBe(false));
});

describe('bmi', () => {
  it('rounds to one decimal', () => expect(bmi(80, 180)).toBe(24.7));
  it('categorises with WHO cut-offs', () => {
    expect(bmiCategory(18.4)).toBe('under');
    expect(bmiCategory(24.7)).toBe('healthy');
    expect(bmiCategory(25)).toBe('over');
    expect(bmiCategory(30)).toBe('obese');
  });
});

describe('suggestBuild', () => {
  it('suggests cut when over', () =>
    expect(suggestBuild({ weightKg: 95, heightCm: 175, experience: 'beginner' })).toBe('cut'));
  it('suggests muscle when under', () =>
    expect(suggestBuild({ weightKg: 55, heightCm: 180, experience: 'beginner' })).toBe('muscle'));
  it('suggests general for healthy beginners', () =>
    expect(suggestBuild({ weightKg: 75, heightCm: 180, experience: 'beginner' })).toBe('general'));
  it('suggests muscle for healthy non-beginners', () =>
    expect(suggestBuild({ weightKg: 75, heightCm: 180, experience: 'intermediate' })).toBe('muscle'));
});

it('names builds as in the spec', () => {
  expect(Object.values(BUILDS).map((b) => b.name)).toEqual([
    'Lose fat (Cut)', 'Lean & toned', 'Build muscle', 'Get stronger', 'General fitness',
  ]);
});
