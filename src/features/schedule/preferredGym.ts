import type { AppData } from '@/domain/types';

/** The gym to build a routine for: the most-used gym, else the first one, else Home. */
export function preferredGymId(d: Pick<AppData, 'sessions' | 'gyms'>): string {
  const counts = new Map<string, number>();
  for (const s of d.sessions) counts.set(s.gymId, (counts.get(s.gymId) ?? 0) + 1);
  const used = [...counts.entries()].filter(([id]) => d.gyms.some((g) => g.id === id)).sort((a, b) => b[1] - a[1]);
  return used[0]?.[0] ?? d.gyms[0]?.id ?? 'home';
}
