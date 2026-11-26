import { FACTS, type Fact, type FactTag } from './index';

export interface FactState { seed: number; seen: string[]; today?: { day: string; id: string } }

/** Small seeded PRNG so each phone (seed) gets its own stable order. */
function rank(seed: number, id: string): number {
  let h = seed >>> 0;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 2654435761) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
  return h;
}

/** Next unseen fact matching any of `tags`; when all matching are seen, a new round starts for them. */
export function nextFact(state: FactState, tags: FactTag[]): { fact: Fact; state: FactState } | null {
  const pool = FACTS.filter((f) => f.tags.some((t) => tags.includes(t)));
  if (pool.length === 0) return null;
  const seen = new Set(state.seen);
  let fresh = pool.filter((f) => !seen.has(f.id));
  let kept = state.seen;
  if (fresh.length === 0) { kept = state.seen.filter((id) => !pool.some((f) => f.id === id)); fresh = pool; }
  const fact = fresh.reduce((a, b) => (rank(state.seed, a.id) <= rank(state.seed, b.id) ? a : b));
  return { fact, state: { ...state, seen: [...kept, fact.id] } };
}

/** One general/legend fact per calendar day (YYYY-MM-DD). */
export function factOfDay(state: FactState, day: string): { fact: Fact; state: FactState } {
  if (state.today?.day === day) {
    const f = FACTS.find((x) => x.id === state.today!.id);
    if (f) return { fact: f, state };
  }
  const r = nextFact(state, ['general', 'legend', 'science', 'nutrition'])!;
  return { fact: r.fact, state: { ...r.state, today: { day, id: r.fact.id } } };
}
