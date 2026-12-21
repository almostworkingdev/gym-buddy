import { dayBurn } from './burn';
import { dayKey } from './challenges';
import { dayTotals } from './food';
import { foodTargets } from './nutrition';
import { nextRoutineDay, weekdayIndex } from './schedule';
import { countsTowardWeek } from './session';
import type { AppData } from './types';

/** What the home screen widget shows. `day` lets the widget notice when its numbers are from yesterday. */
export interface WidgetProps {
  day: string;
  /** e.g. "Mon 21 Dec": shown on the widget so old numbers are obvious if the app hasn't been opened today. */
  dayLabel: string;
  proteinLeft: number;
  proteinGoal: number;
  kcalLeft: number;
  today: string;
  weekDone: number;
  weekGoal: number;
}

/** `burnedKcal`: today's burn as Home shows it (Health Connect if connected); defaults to logged workouts. */
export function widgetProps(d: AppData, now: Date, burnedKcal?: number): WidgetProps | null {
  const p = d.profile;
  if (!p) return null;
  const burned = burnedKcal ?? dayBurn(d.sessions, now, p.weightKg, d.customExercises, null).kcal;
  const target = foodTargets(p, burned, d.food.targets, now);
  const eaten = dayTotals(d.food.entries, now);
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - weekdayIndex(now)).getTime();
  const weekDone = d.sessions.filter((s) => (s.finishedAt ?? s.openedAt) >= monday && countsTowardWeek(s)).length;
  const gymToday = !d.schedule || d.schedule.gymDays.includes(weekdayIndex(now));
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const trainedToday = d.sessions.some((s) => (s.finishedAt ?? s.openedAt) >= startOfDay && countsTowardWeek(s));
  return {
    day: dayKey(now),
    dayLabel: now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', ''),
    proteinLeft: Math.max(0, Math.round(target.protein - eaten.protein)),
    proteinGoal: target.protein,
    kcalLeft: Math.max(0, Math.round(target.kcal - eaten.kcal)),
    today: trainedToday ? 'Workout done' : !gymToday ? 'Rest day' : d.routine ? nextRoutineDay(d.routine).name : 'Workout',
    weekDone,
    weekGoal: d.schedule?.gymDays.length || 3,
  };
}
