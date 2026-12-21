import { bodyCheck } from './bodycheck';
import { strengthSeries, weekStreak } from './progress';
import type { BodyLog, Goal, GoalPart, GoalPartKey, Profile, Session, Sex } from './types';

/** Per-build goals: a measurable target, progress %, staged cuts and Stay fit afterwards. Spec §6.2–6.5. */
export type Values = Partial<Record<GoalPartKey, number>>;

const HEALTHY_FAT = { male: 15, female: 23 };
const LEAN_FAT = { male: 12, female: 20 };
const FFMI_CAP = { male: 23, female: 19.5 };
const FAT_GUARD = { male: 20, female: 28 };
const LIFTS = { male: { bench: 1.0, squat: 1.25, deadlift: 1.5 }, female: { bench: 0.6, squat: 0.9, deadlift: 1.1 } };
const LIFT_IDS = { bench: 'bench_press', squat: 'back_squat', deadlift: 'deadlift' } as const;
const MILESTONES = [25, 50, 75, 100];
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

export function currentValues(p: Profile, logs: BodyLog[], sessions: Session[], now: number): Values {
  const c = bodyCheck(p, logs);
  const out: Values = { weeks: weekStreak(sessions, 3, now) };
  if (c.bodyFat !== null) out.bodyFat = c.bodyFat;
  if (c.ffmi !== null) out.ffmi = c.ffmi;
  if (c.waistToHeight !== null) out.waistToHeight = c.waistToHeight;
  for (const [k, id] of Object.entries(LIFT_IDS) as [keyof typeof LIFT_IDS, string][]) {
    const best = Math.max(0, ...strengthSeries(sessions, id).map((x) => x.v));
    if (best > 0 && p.weightKg > 0) out[k] = r2(best / p.weightKg);
  }
  return out;
}

/** Target for a part once its start is known (cut stages and muscle depend on the start). */
function targetFor(g: Pick<Goal, 'build' | 'sex'>, key: GoalPartKey, start: number | null): number {
  const s: Sex = g.sex;
  if (key === 'bodyFat') {
    if (g.build === 'lean') return LEAN_FAT[s];
    return start === null ? HEALTHY_FAT[s] : r1(Math.max(HEALTHY_FAT[s], start - 5));
  }
  if (key === 'ffmi') return start === null ? FFMI_CAP[s] : r1(Math.min(start + 2, FFMI_CAP[s]));
  if (key === 'bench' || key === 'squat' || key === 'deadlift') return LIFTS[s][key];
  if (key === 'weeks') return 12;
  return 0.5; // waistToHeight
}

export function createGoal(p: Profile, logs: BodyLog[], sessions: Session[], now: number): Goal {
  const cur = currentValues(p, logs, sessions, now);
  const base = { build: p.build, sex: p.sex };
  const part = (key: GoalPartKey, lowerIsBetter: boolean, startIfNone: number | null = null): GoalPart => {
    const start = cur[key] ?? startIfNone;
    return { key, start, target: targetFor(base, key, start), lowerIsBetter };
  };
  const parts: GoalPart[] =
    p.build === 'cut' || p.build === 'lean' ? [part('bodyFat', true)]
      : p.build === 'muscle' ? [part('ffmi', false)]
        : p.build === 'strength' ? [part('bench', false, 0), part('squat', false, 0), part('deadlift', false, 0)]
          : [part('weeks', false, 0), part('waistToHeight', true)];
  return { ...base, startedAt: now, parts, stage: 1, mode: 'goal', milestones: [], ...(p.build === 'muscle' ? { guard: { key: 'bodyFat' as const, max: FAT_GUARD[p.sex] } } : {}) };
}

function partPct(part: GoalPart, value: number | undefined): number | null {
  if (value === undefined || part.start === null) return null;
  const { start, target } = part;
  const met = part.lowerIsBetter ? value <= target : value >= target;
  if (met) return 100;
  // Started already past the target (e.g. a strong lifter, or a new goal after a deep cut): measure from zero.
  const startedPast = part.lowerIsBetter ? start <= target : start >= target;
  if (startedPast) return part.lowerIsBetter ? 0 : Math.round(Math.max(0, Math.min(100, (value / target) * 100)));
  const pct = ((value - start) / (target - start)) * 100;
  return Math.round(Math.max(0, Math.min(100, pct)));
}

/**
 * `measuring`: whether body measurements are on. A missing body measurement only blocks 100 % when
 * measuring is on; a lift never logged (e.g. skipped for an injury) never blocks.
 */
export function goalProgress(g: Goal, cur: Values, measuring = true) {
  const parts = g.parts.map((p) => ({ key: p.key, pct: partPct(p, cur[p.key]), value: cur[p.key] ?? null }));
  const known = parts.map((p) => p.pct).filter((x): x is number => x !== null);
  const avg = known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : null;
  // A goal is only reached when every part is known (e.g. General fitness also needs a waist measurement).
  const BODY: GoalPartKey[] = ['bodyFat', 'ffmi', 'waistToHeight'];
  const blocked = measuring && parts.some((p) => p.pct === null && BODY.includes(p.key));
  const pct = avg !== null && blocked ? Math.min(avg, 99) : avg;
  const guardBroken = !!g.guard && cur.bodyFat !== undefined && cur.bodyFat > g.guard.max;
  return { pct, parts, guardBroken };
}

/** Fills missing starts, records new milestones, moves to the next cut stage or Stay fit at 100 %. */
export function advanceGoal(g: Goal, cur: Values, now: number, measuring = true): { goal: Goal; newMilestones: number[] } {
  let goal: Goal = {
    ...g,
    parts: g.parts.map((p) => (p.start === null && cur[p.key] !== undefined ? { ...p, start: cur[p.key]!, target: targetFor(g, p.key, cur[p.key]!) } : p)),
  };
  if (goal.mode === 'stay') return { goal, newMilestones: [] };
  const { pct } = goalProgress(goal, cur, measuring);
  if (pct === null) return { goal, newMilestones: [] };
  const newMilestones = MILESTONES.filter((m) => pct >= m && !goal.milestones.includes(m));
  goal = { ...goal, milestones: [...goal.milestones, ...newMilestones] };
  if (pct < 100) return { goal, newMilestones };
  const fat = cur.bodyFat;
  if (goal.build === 'cut' && fat !== undefined && fat > HEALTHY_FAT[goal.sex]) {
    // Staged cut: next stage from here, never below the healthy target.
    return { goal: { ...goal, stage: goal.stage + 1, milestones: [], parts: [{ key: 'bodyFat', start: fat, target: targetFor(goal, 'bodyFat', fat), lowerIsBetter: true }] }, newMilestones };
  }
  const reached = goal.parts.map((p) => ({ ...p, target: p.key === 'weeks' ? 1 : (cur[p.key] ?? p.target) }));
  return { goal: { ...goal, mode: 'stay', reachedAt: now, parts: reached, stayWeeks: 0 }, newMilestones };
}

/** Stay fit: keep what you reached, within a band. */
export function stayStatus(g: Goal, cur: Values): { inRange: boolean } {
  const ok = g.parts.every((p) => {
    const v = cur[p.key];
    if (v === undefined) return true; // no new data: don't count against you
    switch (p.key) {
      case 'bodyFat': return Math.abs(v - p.target) <= 2;
      case 'ffmi': return v >= p.target - 0.5;
      case 'waistToHeight': return v <= 0.5;
      case 'weeks': return v >= 1;
      default: return v >= p.target * 0.9;
    }
  });
  return { inRange: ok };
}
