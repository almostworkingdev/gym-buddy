import type { Session } from '@/domain/types';

/** A finished session with done sets: [exerciseId, kg, reps][]. */
export function sessionWith(sets: [string, number, number][], at = Date.UTC(2026, 10, 30), minutes = 45, intensity?: 'easy' | 'medium' | 'hard' | 'buildup'): Session {
  return {
    id: `s${at}`, gymId: 'g', openedAt: at - 60_000, firstSetAt: at, finishedAt: at + minutes * 60_000, pauses: [],
    exercises: sets.map(([exerciseId, weightKg, reps], i) => ({ id: `l${i}`, exerciseId, sets: [{ id: `x${i}`, weightKg, reps, durationSec: null, distanceKm: null, level: null, done: true }] })),
    ...(intensity ? { plan: { routineDayId: null, intensity } as Session['plan'] } : {}),
  };
}
