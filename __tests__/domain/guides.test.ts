import { EXERCISES } from '@/domain/catalog';
import { STANDING, joints } from '@/domain/figure';
import { GUIDES, guideFor } from '@/domain/guides';

const UPPER = ['chest', 'back', 'shoulders', 'biceps', 'triceps'];
const upperIds = EXERCISES.filter((e) => e.kind !== 'cardio' && e.muscles.some((m) => UPPER.includes(m)) &&
  !e.muscles.some((m) => ['quads', 'hamstrings', 'glutes', 'calves'].includes(m)) || e.id === 'deadlift').map((e) => e.id);

it('standing figure: head above hips above feet', () => {
  const j = joints(STANDING);
  expect(j.head[1]).toBeLessThan(j.hip[1]);
  expect(j.hip[1]).toBeLessThan(j.foot[1]);
});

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

it('every pose stays inside the drawing box', () => {
  for (const [id, g] of Object.entries(GUIDES)) {
    for (const pose of g.poses) {
      const j = joints(pose);
      for (const [name, [x, y]] of Object.entries(j)) {
        const pad = name === 'head' ? 5 : 0;
        expect([id, name, x - pad >= 0 && x + pad <= 100 && y - pad >= 0 && y + pad <= 100]).toEqual([id, name, true]);
      }
    }
  }
});

it('start and end poses differ, so the figure visibly moves', () => {
  for (const [id, g] of Object.entries(GUIDES)) expect([id, JSON.stringify(g.poses[0]) !== JSON.stringify(g.poses[1])]).toEqual([id, true]);
});

it('custom exercises fall back to a standing figure', () => {
  const g = guideFor({ id: 'c1', name: 'Sled', kind: 'strength', muscles: [], equipment: [], avoidWith: [], alternatives: [], howTo: ['Push it.', 'Walk.'], custom: true });
  expect(g.poses[0]).toEqual(STANDING);
  expect(g.cues).toEqual(['Push it.', 'Walk.']);
});
