import { EXERCISES } from '@/domain/catalog';
import { GUIDES, guideFor } from '@/domain/guides';

const UPPER = ['chest', 'back', 'shoulders', 'biceps', 'triceps'];
const upperIds = EXERCISES.filter((e) => e.kind !== 'cardio' && e.muscles.some((m) => UPPER.includes(m)) &&
  !e.muscles.some((m) => ['quads', 'hamstrings', 'glutes', 'calves'].includes(m)) || e.id === 'deadlift').map((e) => e.id);

it('every upper-body exercise has a full guide', () => {
  for (const id of upperIds) {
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
