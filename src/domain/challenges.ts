import { dayBurn } from './burn';
import { dayTotals } from './food';
import { foodTargets } from './nutrition';
import { countsTowardWeek, e1rm } from './session';
import type { AppData, BuildId, ChallengeId, Session } from './types';

export type { ChallengeId };

/** Weekly mini challenges, picked by the app and ticked off automatically from what you log. */

export const CHALLENGES: Record<ChallengeId, { title: string; builds?: BuildId[]; needs?: 'measuring' | 'health' }> = {
  protein5: { title: 'Hit your protein 5 of 7 days' },
  workouts3: { title: '3 workouts this week' },
  liftPr: { title: 'Beat a lift (new best)', builds: ['muscle', 'strength', 'lean', 'general'] },
  measure: { title: 'Log waist + neck', needs: 'measuring' },
  kcal5: { title: 'Stay within 10% of calories 5 days', builds: ['cut', 'lean', 'muscle'] },
  steps4: { title: '7,000+ steps on 4 days', needs: 'health' },
  workouts4: { title: '4 workouts this week' },
  protein7: { title: 'Hit your protein every day' },
};

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function weekKey(d: Date): string {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return dayKey(m);
}

function weekRange(week: string): [number, number] {
  const [y, m, d] = week.split('-').map(Number);
  return [new Date(y, m - 1, d).getTime(), new Date(y, m - 1, d + 7).getTime()];
}

function rand(seed: number, s: string): number {
  let h = seed >>> 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 2654435761) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13;
  return h >>> 0;
}

export function pickWeek(seed: number, week: string, ctx: { build: BuildId; measuring: boolean; health: boolean }): ChallengeId[] {
  const pool = (Object.keys(CHALLENGES) as ChallengeId[]).filter((id) => {
    const c = CHALLENGES[id];
    if (c.builds && !c.builds.includes(ctx.build)) return false;
    if (c.needs === 'measuring' && !ctx.measuring) return false;
    if (c.needs === 'health' && !ctx.health) return false;
    return true;
  });
  const picked = pool.map((id) => ({ id, r: rand(seed, `${week}:${id}`) })).sort((a, b) => a.r - b.r).map((x) => x.id);
  // Never two workout-count challenges in one week.
  const out: ChallengeId[] = [];
  for (const id of picked) {
    if (out.length === 3) break;
    if ((id === 'workouts3' || id === 'workouts4') && out.some((x) => x === 'workouts3' || x === 'workouts4')) continue;
    if ((id === 'protein5' || id === 'protein7') && out.some((x) => x === 'protein5' || x === 'protein7')) continue;
    out.push(id);
  }
  return out;
}

const finishedIn = (s: Session, [a, b]: [number, number]) => { const t = s.finishedAt ?? s.openedAt; return t >= a && t < b; };

function bestByExercise(s: Session): Map<string, number> {
  const m = new Map<string, number>();
  for (const l of s.exercises) for (const x of l.sets) {
    if (x.done && x.weightKg && x.reps) m.set(l.exerciseId, Math.max(m.get(l.exerciseId) ?? 0, e1rm(x.weightKg, x.reps)));
  }
  return m;
}

function daysOf(range: [number, number]): Date[] {
  const start = new Date(range[0]);
  return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12));
}

/** `stepDays`: local days (YYYY-MM-DD) where Health Connect showed 7,000+ steps. */
export function challengeDone(id: ChallengeId, data: AppData, week: string, stepDays: string[]): boolean {
  const range = weekRange(week);
  const p = data.profile;
  const workouts = data.sessions.filter((s) => finishedIn(s, range) && countsTowardWeek(s)).length;
  const days = daysOf(range);
  switch (id) {
    case 'workouts3': return workouts >= 3;
    case 'workouts4': return workouts >= 4;
    case 'protein5':
    case 'protein7': {
      if (!p) return false;
      const goal = foodTargets(p, 0, data.food.targets, new Date(range[0])).protein;
      const hit = days.filter((d) => dayTotals(data.food.entries, d).protein >= goal).length;
      return hit >= (id === 'protein5' ? 5 : 7);
    }
    case 'kcal5': {
      if (!p) return false;
      const recorded = data.challenges.kcalDays ?? [];
      const hit = days.filter((d) => {
        if (recorded.includes(dayKey(d))) return true;
        const eaten = dayTotals(data.food.entries, d).kcal;
        if (!eaten) return false;
        const burned = dayBurn(data.sessions, d, p.weightKg, data.customExercises, null).kcal;
        const target = foodTargets(p, burned, data.food.targets, d).kcal;
        return Math.abs(eaten - target) <= target * 0.1;
      }).length;
      return hit >= 5;
    }
    case 'measure': return data.bodyLogs.some((l) => l.at >= range[0] && l.at < range[1] && l.cm?.waist && l.cm?.neck);
    case 'steps4': return stepDays.filter((d) => { const t = new Date(`${d}T12:00`).getTime(); return t >= range[0] && t < range[1]; }).length >= 4;
    case 'liftPr': {
      const sorted = [...data.sessions].sort((a, b) => (a.finishedAt ?? a.openedAt) - (b.finishedAt ?? b.openedAt));
      const best = new Map<string, number>();
      for (const s of sorted) {
        const mine = bestByExercise(s);
        if (finishedIn(s, range) && [...mine].some(([ex, v]) => best.has(ex) && v > best.get(ex)!)) return true;
        for (const [ex, v] of mine) best.set(ex, Math.max(best.get(ex) ?? 0, v));
      }
      return false;
    }
  }
}
