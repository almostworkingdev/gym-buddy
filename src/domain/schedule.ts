import type { DaySchedule, Routine, RoutineDay, Schedule } from './types';

export function defaultSchedule(): Schedule {
  const work = (): DaySchedule => ({ type: 'home', start: '08:00', end: '17:00', commuteMin: 0 });
  const off = (): DaySchedule => ({ type: 'off', start: '08:00', end: '17:00', commuteMin: 0 });
  return {
    days: [work(), work(), work(), work(), work(), off(), off()],
    trainPref: 'after',
    gymDays: [],
    gymDaysCustom: false,
    reminder: { enabled: false, time: '17:30' },
  };
}

function* combinations(n: number, k: number, start = 0, acc: number[] = []): Generator<number[]> {
  if (acc.length === k) { yield acc.slice(); return; }
  for (let i = start; i < n; i++) { acc.push(i); yield* combinations(n, k, i + 1, acc); acc.pop(); }
}

/** Best `count` gym days: avoid office days and back-to-back days (Sun–Mon counts); ties → earliest days. */
export function suggestGymDays(days: DaySchedule[], count: number): number[] {
  const k = Math.max(0, Math.min(7, count));
  let best: number[] = [];
  let bestScore = -Infinity;
  for (const combo of combinations(7, k)) {
    const set = new Set(combo);
    let score = 0;
    for (const d of combo) {
      score += days[d]?.type === 'office' ? -10 : 1;
      if (set.has((d + 1) % 7)) score -= 6;
    }
    if (score > bestScore) { bestScore = score; best = combo; }
  }
  return best;
}

export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

export function nextRoutineDay(routine: Routine): RoutineDay {
  return routine.days[routine.nextIndex % routine.days.length];
}
