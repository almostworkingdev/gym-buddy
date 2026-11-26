import { EXERCISES } from '@/domain/catalog';
import { GUIDES, guideFor } from '@/domain/guides';

it('every catalog exercise has a full guide', () => {
  for (const id of EXERCISES.map((e) => e.id)) {
    const g = GUIDES[id];
    expect([id, !!g]).toEqual([id, true]);
    expect(g.setup.length).toBeGreaterThan(10);
    expect(g.cues).toHaveLength(3);
    expect(g.mistakes.length).toBeGreaterThanOrEqual(1);
    expect(g.stopIf.length).toBeGreaterThan(10);
  }
});

it('custom exercises fall back to their how-to lines', () => {
  const g = guideFor({ id: 'c1', name: 'Sled', kind: 'strength', muscles: [], equipment: [], avoidWith: [], alternatives: [], howTo: ['Push it.', 'Walk.'], custom: true });
  expect(g.cues).toEqual(['Push it.', 'Walk.']);
});
