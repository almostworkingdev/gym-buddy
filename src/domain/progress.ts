import { countsTowardWeek, e1rm } from './session';
import type { BodyLog, MeasureKey, Session, Sex } from './types';

const DAY = 86_400_000;
export type Point = { at: number; v: number };

export function navyBodyFat(sex: Sex, heightCm: number, cm: Partial<Record<MeasureKey, number>>): number | null {
  const { waist, neck, hips } = cm;
  if (!waist || !neck || heightCm <= 0) return null;
  const girth = sex === 'male' ? waist - neck : hips ? waist + hips - neck : 0;
  if (girth <= 0) return null;
  const bf = sex === 'male'
    ? 495 / (1.0324 - 0.19077 * Math.log10(girth) + 0.15456 * Math.log10(heightCm)) - 450
    : 495 / (1.29579 - 0.35004 * Math.log10(girth) + 0.221 * Math.log10(heightCm)) - 450;
  return Number.isFinite(bf) ? Math.round(bf * 10) / 10 : null;
}

const oldestFirst = (logs: BodyLog[]) => [...logs].sort((a, b) => a.at - b.at);

export function weightSeries(logs: BodyLog[]): Point[] {
  return oldestFirst(logs).flatMap((l) => (l.weightKg ? [{ at: l.at, v: l.weightKg }] : []));
}

export function measureSeries(logs: BodyLog[], key: MeasureKey): Point[] {
  return oldestFirst(logs).flatMap((l) => (l.cm?.[key] ? [{ at: l.at, v: l.cm[key]! }] : []));
}

/** Latest weight minus the latest weight at or before `days` ago. */
export function weightChange(logs: BodyLog[], days: number, now: number): number | null {
  const s = weightSeries(logs);
  const latest = s.at(-1);
  const before = s.filter((p) => p.at <= now - days * DAY).at(-1);
  return latest && before && latest !== before ? Math.round((latest.v - before.v) * 10) / 10 : null;
}

export function strengthSeries(sessions: Session[], exerciseId: string): Point[] {
  return [...sessions].sort((a, b) => a.openedAt - b.openedAt).flatMap((s) => {
    const best = Math.max(0, ...s.exercises.filter((l) => l.exerciseId === exerciseId)
      .flatMap((l) => l.sets.filter((x) => x.done && x.weightKg && x.reps).map((x) => e1rm(x.weightKg!, x.reps!))));
    return best > 0 ? [{ at: s.finishedAt ?? s.openedAt, v: best }] : [];
  });
}

function mondayOf(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** Weeks in a row hitting the target, counting back from last week; this week adds one once met. */
export function weekStreak(sessions: Session[], target: number, now: number): number {
  const perWeek = new Map<number, number>();
  for (const s of sessions) {
    if (!countsTowardWeek(s)) continue;
    const w = mondayOf(s.finishedAt ?? s.openedAt);
    perWeek.set(w, (perWeek.get(w) ?? 0) + 1);
  }
  const thisWeek = mondayOf(now);
  let streak = (perWeek.get(thisWeek) ?? 0) >= target ? 1 : 0;
  for (let w = mondayOf(thisWeek - DAY); (perWeek.get(w) ?? 0) >= target; w = mondayOf(w - DAY)) streak += 1;
  return streak;
}

const lastCheckIn = (logs: BodyLog[]) => logs.filter((l) => l.checkIn).sort((a, b) => b.at - a.at)[0];

export function checkInDue(logs: BodyLog[], sessions: Session[], checkInDays: number, now: number): boolean {
  if (!sessions.some((s) => s.finishedAt)) return false;
  const last = lastCheckIn(logs);
  if (!last) return true;
  const day = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  return Math.round((day(now) - day(last.at)) / DAY) >= checkInDays;   // calendar days, not exact hours
}

/** Latest answered check-in reported energy or sleep of 2 or less. */
/** Web data lives in the browser and can be cleared: remind monthly once there are workouts. */
export function backupDue(lastBackupAt: number | undefined, workouts: number, now: number): boolean {
  if (workouts === 0) return false;
  return lastBackupAt === undefined || now - lastBackupAt >= 30 * DAY;
}

export function lowEnergy(logs: BodyLog[]): boolean {
  const c = lastCheckIn(logs)?.checkIn;
  return !!c && 'energy' in c && (c.energy <= 2 || c.sleep <= 2);
}
