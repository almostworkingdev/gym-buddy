import { bodyCheck, fatBand, ffmi, latestMeasures, muscleBand, suggestFromBands, waistToHeight } from '@/domain/bodycheck';
import { suggestBuild } from '@/domain/body';
import type { BodyLog, Profile } from '@/domain/types';

const man: Profile = { name: 'J', dob: '1999-01-01', sex: 'male', heightCm: 180, weightKg: 80, experience: 'beginner', injuries: [], build: 'general', measuringEnabled: true };
const woman: Profile = { ...man, sex: 'female', heightCm: 165, weightKg: 60 };

it('FFMI and waist-to-height', () => {
  expect(ffmi(80, 180, 15)).toBe(21);
  expect(ffmi(60, 165, 25)).toBe(17.4);
  expect(waistToHeight(85, 180)).toBe(0.47);
});
it('bands by sex', () => {
  expect([14, 18, 25].map((b) => fatBand('male', b))).toEqual(['lean', 'average', 'high']);
  expect([22, 27, 31].map((b) => fatBand('female', b))).toEqual(['lean', 'average', 'high']);
  expect([18, 20, 23].map((f) => muscleBand('male', f))).toEqual(['low', 'trained', 'high']);
  expect([14, 16, 19].map((f) => muscleBand('female', f))).toEqual(['low', 'trained', 'high']);
});
it('suggests a build from fat + muscle', () => {
  expect(suggestFromBands('high', 'trained')).toBe('cut');
  expect(suggestFromBands('average', 'low')).toBe('muscle');
  expect(suggestFromBands('lean', 'low')).toBe('muscle');
  expect(suggestFromBands('average', 'trained')).toBe('lean');
  expect(suggestFromBands('lean', 'trained')).toBe('strength');
  expect(suggestFromBands('lean', 'high')).toBe('strength');
});
it('latest value per measurement wins', () => {
  const logs: BodyLog[] = [{ id: 'b', at: 2, cm: { waist: 84 } }, { id: 'a', at: 1, cm: { waist: 90, neck: 38 } }];
  expect(latestMeasures(logs)).toEqual({ waist: 84, neck: 38 });
});
it('bodyCheck: full read, rough fallback, women need hips', () => {
  const c = bodyCheck(man, [{ id: 'a', at: 1, cm: { waist: 85, neck: 38 } }]);
  expect(c.rough).toBe(false);
  expect(c.bodyFat).not.toBeNull();
  expect(c.ffmi).not.toBeNull();
  expect(c.waistToHeight).toBe(0.47);
  const none = bodyCheck(man, []);
  expect(none).toMatchObject({ rough: true, bodyFat: null, ffmi: null, fat: null, muscle: null, suggested: suggestBuild(man) });
  expect(bodyCheck(woman, [{ id: 'a', at: 1, cm: { waist: 75, neck: 32 } }])).toMatchObject({ rough: true, bodyFat: null });
});
