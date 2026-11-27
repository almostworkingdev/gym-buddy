import { FACTS, type FactTag } from '@/domain/facts/index';
import { factOfDay, nextFact, type FactState } from '@/domain/facts/engine';

const TAGS: FactTag[] = ['general', 'legend', 'science', 'nutrition', 'chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core', 'cardio'];
const fresh = (seed: number): FactState => ({ seed, seen: [] });

describe('fact library', () => {
  it('has at least 250 facts with unique ids', () => {
    expect(FACTS.length).toBeGreaterThanOrEqual(250);
    expect(new Set(FACTS.map((f) => f.id)).size).toBe(FACTS.length);
  });
  it('every muscle has at least 8 facts for rest-timer variety', () => {
    for (const m of ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core', 'cardio'] as FactTag[]) {
      expect([m, FACTS.filter((f) => f.tags.includes(m)).length >= 8]).toEqual([m, true]);
    }
  });
  it('has no duplicate texts', () => expect(new Set(FACTS.map((f) => f.text)).size).toBe(FACTS.length));
  it('uses known tags and short text', () => {
    for (const f of FACTS) {
      expect(f.tags.length).toBeGreaterThan(0);
      for (const t of f.tags) expect(TAGS).toContain(t);
      expect(f.text.length).toBeLessThan(220);
    }
  });
});

describe('engine', () => {
  it('never repeats a fact until every matching fact has been seen', () => {
    const tags: FactTag[] = ['general', 'legend', 'science', 'nutrition'];
    const poolSize = FACTS.filter((f) => f.tags.some((t) => tags.includes(t))).length;
    let s = fresh(42); const ids: string[] = [];
    for (let i = 0; i < poolSize; i++) { const r = nextFact(s, tags)!; ids.push(r.fact.id); s = r.state; }
    expect(new Set(ids).size).toBe(poolSize);
  });
  it('starts a new round once all matching facts are seen', () => {
    const pool = FACTS.filter((f) => f.tags.includes('calves'));
    let s = fresh(1);
    for (let i = 0; i < pool.length; i++) s = nextFact(s, ['calves'])!.state;
    expect(nextFact(s, ['calves'])).not.toBeNull();
  });
  it('two phones get different orders', () => {
    const a = nextFact(fresh(1), ['general'])!.fact.id;
    const orders = [2, 3, 4, 5, 6].map((seed) => nextFact(fresh(seed), ['general'])!.fact.id);
    expect(orders.some((id) => id !== a)).toBe(true);
  });
  it('matches the context tags', () => {
    const r = nextFact(fresh(9), ['quads'])!;
    expect(r.fact.tags).toContain('quads');
  });
  it('fact of the day stays the same all day and changes the next day', () => {
    const d1 = factOfDay(fresh(3), '2026-11-26');
    expect(factOfDay(d1.state, '2026-11-26').fact.id).toBe(d1.fact.id);
    expect(factOfDay(d1.state, '2026-11-27').fact.id).not.toBe(d1.fact.id);
  });
});
