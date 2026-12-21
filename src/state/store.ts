import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { createSession, reduceSession, summarizeSession, type SessionAction } from '@/domain/session';
import { HOME_GYM } from '@/domain/catalog';
import { newSeed, withDefaults } from '@/domain/migrate';
import { factOfDay, nextFact } from '@/domain/facts/engine';
import type { Fact, FactTag } from '@/domain/facts/index';
import { prescribeSession, roundLoad } from '@/domain/prescription';
import { daysPerWeek, generateRoutine } from '@/domain/program';
import { adjustTraining, applyProgression, intensityReached, lowerTarget, raiseTarget } from '@/domain/progression';
import { newId } from '@/domain/units';
import { dayTotals, entryFor, findFood, recipeTotals } from '@/domain/food';
import { COMEBACK, comebackWeek, needsComeback } from '@/domain/warmup';
import { dayBurn } from '@/domain/burn';
import { foodTargets } from '@/domain/nutrition';
import { advanceGoal, createGoal, currentValues, stayStatus } from '@/domain/goals';
import { challengeDone, dayKey, pickWeek, weekKey } from '@/domain/challenges';
import { nextRoutineDay, suggestGymDays } from '@/domain/schedule';
import {
  emptyAppData, type AppData, type Exercise, type Gym, type Intensity, type Profile, type RoutineDay, type Schedule,
  type SessionSummary, type Settings, type Units, type BodyLog, type CheckIn,
  type Food, type FoodData, type FoodEntry, type Recipe, type ChallengeId, type RestAlert,
} from '@/domain/types';

export interface AppActions {
  completeOnboarding(p: Profile): void;
  updateProfile(patch: Partial<Profile>): void;
  setUnits(u: Units): void;
  setTheme(t: Settings['theme']): void;
  upsertGym(g: Gym): void;
  deleteGym(id: string): void;
  addCustomExercise(e: Exercise): void;
  startSession(gymId: string): void;
  dispatchSession(a: SessionAction): void;
  finishSession(now: number, opts?: { endedEarly?: boolean }): SessionSummary;
  setSchedule(s: Schedule): void;
  generateRoutineFor(gymId: string): void;
  updateRoutineDay(day: RoutineDay): void;
  startPlannedSession(gymId: string, intensity: Intensity, now: number): { swaps: { from: string; to: string }[]; skipped: string[] };
  lowerExerciseTarget(exerciseId: string): void;
  /** Easing back in after a break (2 lighter weeks), started by hand or stopped. */
  setComeback(on: boolean, now?: number): void;
  markWantedMore(): void;
  /** After a goal/experience change: new routine for the same gym; re-suggest gym days unless the user picked them. */
  rebuildForProfile(): void;
  addBodyLog(log: Omit<BodyLog, 'id' | 'at'> & { at?: number }): void;
  submitCheckIn(answer: Exclude<CheckIn, { skipped: true }> | 'skip', body: Pick<BodyLog, 'weightKg' | 'cm'>, now: number): void;
  deleteBodyLog(id: string): void;
  /** Log a food by grams, or a quick add ({ name, protein, kcal }). */
  logFood(food: Food | Pick<FoodEntry, 'name' | 'protein' | 'kcal'>, grams?: number, at?: number): void;
  /** Change the grams of an entry; protein/kcal scale with it. */
  editEntry(id: string, grams: number): void;
  deleteEntry(id: string): void;
  /** Add or update a custom/scanned food; a food with the same barcode is replaced. */
  saveFood(food: Omit<Food, 'id'> & { id?: string }): Food;
  saveRecipe(r: Omit<Recipe, 'id' | 'createdAt'> & { id?: string }, now?: number): Recipe;
  deleteRecipe(id: string): void;
  logRecipePortion(id: string, portions: number, at?: number): void;
  setFoodTargets(t: FoodData['targets']): void;
  setCheckInDays(d: 7 | 14): void;
  setListenVideos(v: Settings['listenVideos']): void;
  setHealthConnect(on: boolean): void;
  setLastUpdateCheck(at: number): void;
  setRestAlert(m: RestAlert): void;
  setSeenWhatsNew(version: string): void;
  /** Remember (or with null, forget) the rest length for an exercise. */
  setExerciseRest(exerciseId: string, sec: number | null): void;
  /** Re-checks the goal and this week's challenges. Returns new milestones and newly completed challenges to celebrate. */
  refreshGoals(now: number, health?: { activeKcal: number; stepDays: string[]; canSteps?: boolean }): { milestones: number[]; completed: ChallengeId[] };
  /** "Set a new goal": start over from today's numbers. */
  resetGoal(now: number): void;
  /** Last refresh's wins, waiting to be celebrated (not saved). */
  celebrate: { milestones: number[]; completed: ChallengeId[] } | null;
  dismissCelebrate(): void;
  markBackedUp(at: number): void;
  takeFact(tags: FactTag[]): Fact | null;
  todayFact(day: string): Fact;
  discardSession(): void;
  deleteSession(id: string): void;
  replaceAll(d: AppData): void;
}
/** Not persisted: whether saved data has finished loading, and whether it was unreadable. */
export interface LoadStatus { loaded: boolean; loadFailed: boolean; }
export type AppState = AppData & AppActions & LoadStatus;

export const PERSIST_KEY = 'gym-buddy-v1';

/** Just the saved data (no actions or load status): what's persisted and backed up. */
export const appData = (s: AppData): AppData => ({
  version: s.version, profile: s.profile, settings: s.settings, gyms: s.gyms, sessions: s.sessions,
  active: s.active, customExercises: s.customExercises, schedule: s.schedule, routine: s.routine,
  targets: s.targets, training: s.training, bodyLogs: s.bodyLogs, facts: s.facts, food: s.food,
  goal: s.goal, challenges: s.challenges,
});

export const RECOVERY_PREFIX = `${'gym-buddy-v1'}-recovered-`;

/** Copies an unreadable saved entry aside before anything can overwrite it. */
function keepRecoveryCopy(storage: StateStorage, done: () => void) {
  const finish = (raw: string | null) => {
    const r = raw === null ? null : storage.setItem(`${RECOVERY_PREFIX}${Date.now()}`, raw);
    if (r instanceof Promise) r.then(done, done); else done();
  };
  try {
    const raw = storage.getItem(PERSIST_KEY);
    if (raw !== null && typeof raw === 'object' && 'then' in raw) raw.then(finish, () => done());
    else finish(raw);
  } catch {
    done();
  }
}

export interface StoreEffects { onScheduleChange?(s: Schedule): void }

export function createAppStore(storage: StateStorage, effects: StoreEffects = {}) {
  let setStatus: (s: LoadStatus) => void = () => {};
  return create<AppState>()(
    persist(
      (set, get) => ({
        ...emptyAppData,
        facts: { seed: newSeed(), seen: [] },
        loaded: false,
        loadFailed: false,
        completeOnboarding: (p) => set({ profile: p }),
        updateProfile: (patch) => {
          const cur = get().profile;
          // A new build means a new goal (recreated on the next refresh).
          if (cur) set({ profile: { ...cur, ...patch }, ...(patch.build && patch.build !== cur.build ? { goal: null } : {}) });
        },
        setUnits: (units) => set({ settings: { ...get().settings, units } }),
        setTheme: (theme) => set({ settings: { ...get().settings, theme } }),
        upsertGym: (g) => {
          const gyms = get().gyms;
          set({ gyms: gyms.some((x) => x.id === g.id) ? gyms.map((x) => (x.id === g.id ? g : x)) : [...gyms, g] });
        },
        deleteGym: (id) => set({ gyms: get().gyms.filter((g) => g.id !== id) }),
        addCustomExercise: (e) => set({ customExercises: [...get().customExercises, { ...e, custom: true }] }),
        startSession: (gymId) => set({ active: createSession(gymId, Date.now()) }),
        dispatchSession: (a) => {
          const s = get().active;
          if (s) set({ active: reduceSession(s, a) });
        },
        finishSession: (now, opts = {}) => {
          const st = get();
          const s = st.active;
          if (!s) throw new Error('No active session');
          const reached = intensityReached(s, st.targets) ?? undefined;
          const plan = s.plan ? { ...s.plan, ...(opts.endedEarly ? { endedEarly: true } : {}), ...(reached ? { reached } : {}) } : undefined;
          const done = { ...s, finishedAt: now, ...(plan ? { plan } : {}) };
          const summary = { ...summarizeSession(done, st.sessions, now), ...(reached ? { buildUp: reached } : {}) };
          const patch: Partial<AppData> = { active: null, sessions: [done, ...st.sessions] };
          if (plan && st.profile && !plan.comeback) {
            patch.targets = applyProgression(done, st.targets, st.profile.build, st.customExercises);
            patch.training = adjustTraining(st.training, plan, summary.setsDone);
            const trained = st.routine?.days.findIndex((d) => d.id === plan.routineDayId) ?? -1;
            if (st.routine && trained >= 0) {
              patch.routine = { ...st.routine, nextIndex: (trained + 1) % st.routine.days.length };
            }
          }
          set(patch);
          return summary;
        },
        setSchedule: (schedule) => { set({ schedule }); effects.onScheduleChange?.(schedule); },
        generateRoutineFor: (gymId) => {
          const st = get();
          if (!st.profile) return;
          const gym = st.gyms.find((g) => g.id === gymId) ?? HOME_GYM;
          set({ routine: generateRoutine(st.profile, gym, st.customExercises) });
        },
        updateRoutineDay: (day) => {
          const r = get().routine;
          if (r) set({ routine: { ...r, days: r.days.map((d) => (d.id === day.id ? day : d)) } });
        },
        startPlannedSession: (gymId, intensity, now) => {
          const r0 = get().routine;
          // A routine made at set-up for Home is rebuilt for the first real gym, until it has been trained with.
          const builtAtHomeUnused = r0?.basis.gymId === 'home' && gymId !== 'home' && !get().sessions.some((x) => x.plan);
          if (!r0 || builtAtHomeUnused) get().generateRoutineFor(gymId);
          const st = get();
          if (!st.profile || !st.routine) return { swaps: [], skipped: [] };
          const day = nextRoutineDay(st.routine);
          const gym = st.gyms.find((g) => g.id === gymId) ?? HOME_GYM;
          // Back after 14+ days off: two lighter weeks so the first session doesn't flatten you.
          const training = needsComeback(st.sessions, now) && !comebackWeek(st.training.comeback, now)
            ? { ...st.training, comeback: { startedAt: now } } : st.training;
          const week = comebackWeek(training.comeback, now);
          const rx = prescribeSession({ day, gym, profile: st.profile, intensity, targets: st.targets, training, custom: st.customExercises, ...(week ? { comeback: COMEBACK[week] } : {}) });
          set({
            training,
            active: {
              ...createSession(gymId, now), exercises: rx.exercises,
              plan: { routineDayId: day.id, intensity, targetMinutes: training.targetMinutes, plannedSets: rx.plannedSets, ...(week ? { comeback: week } : {}) },
            },
          });
          return { swaps: rx.swaps, skipped: rx.skipped };
        },
        setComeback: (on, now = Date.now()) => {
          const { comeback: _old, ...rest } = get().training;
          set({ training: on ? { ...rest, comeback: { startedAt: now } } : rest });
        },
        lowerExerciseTarget: (exerciseId) => {
          const st = get();
          const t = st.targets[exerciseId];
          if (!t) return;
          const lowered = lowerTarget(t);
          const scale = t.weightKg && lowered.weightKg !== null ? lowered.weightKg / t.weightKg : 1;
          const active = st.active && {
            ...st.active,
            exercises: st.active.exercises.map((l) => l.exerciseId !== exerciseId ? l : {
              ...l,
              sets: l.sets.map((x) => x.done ? x : {
                ...x,
                weightKg: x.weightKg === null ? null : roundLoad(x.weightKg * scale),
                reps: t.weightKg === null && x.reps !== null ? Math.min(x.reps, lowered.reps) : x.reps,
              }),
            }),
          };
          set({ targets: { ...st.targets, [exerciseId]: lowered }, active });
        },
        addBodyLog: (log) => {
          const st = get();
          set({
            bodyLogs: [{ ...log, at: log.at ?? Date.now(), id: newId() }, ...st.bodyLogs].sort((a, b) => b.at - a.at),
            ...(log.weightKg && st.profile ? { profile: { ...st.profile, weightKg: log.weightKg } } : {}),
          });
        },
        submitCheckIn: (answer, body, now) => {
          const st = get();
          if (answer !== 'skip' && answer.feel !== 'right' && st.profile) {
            const build = st.profile.build;
            const targets = Object.fromEntries(Object.entries(st.targets).map(([id, t]) =>
              [id, answer.feel === 'easy' ? raiseTarget(t, id, build) : lowerTarget(t)]));
            set({ targets });
          }
          get().addBodyLog({ at: now, ...body, checkIn: answer === 'skip' ? { skipped: true } : answer });
        },
        deleteBodyLog: (id) => set({ bodyLogs: get().bodyLogs.filter((l) => l.id !== id) }),
        logFood: (food, grams, at = Date.now()) => {
          const e = 'per100' in food ? entryFor(food, grams ?? food.servingG ?? 100, at) : { ...food, at };
          const food_ = get().food;
          set({ food: { ...food_, entries: [{ ...e, id: newId() }, ...food_.entries].sort((a, b) => b.at - a.at) } });
        },
        editEntry: (id, grams) => {
          const f = get().food;
          set({ food: { ...f, entries: f.entries.map((e) => {
            if (e.id !== id || !e.grams) return e;
            const food = e.foodId ? findFood(e.foodId, f.foods) : undefined;
            // Recompute from the food when we still have it; scaling rounded numbers drifts.
            if (food) return { ...entryFor(food, grams, e.at), id: e.id, name: e.name };
            return { ...e, grams, protein: Math.round(e.protein * grams / e.grams * 10) / 10, kcal: Math.round(e.kcal * grams / e.grams) };
          }) } });
        },
        deleteEntry: (id) => { const f = get().food; set({ food: { ...f, entries: f.entries.filter((e) => e.id !== id) } }); },
        saveFood: (food) => {
          const f = get().food;
          const old = f.foods.find((x) => x.id === food.id || (food.barcode && x.barcode === food.barcode));
          const saved: Food = { ...food, id: old?.id ?? food.id ?? `c-${newId()}` };
          set({ food: { ...f, foods: old ? f.foods.map((x) => (x === old ? saved : x)) : [...f.foods, saved] } });
          return saved;
        },
        saveRecipe: (r, now = Date.now()) => {
          const f = get().food;
          const old = f.recipes.find((x) => x.id === r.id);
          const saved: Recipe = { ...r, id: old?.id ?? `r-${newId()}`, createdAt: old?.createdAt ?? now };
          set({ food: { ...f, recipes: old ? f.recipes.map((x) => (x === old ? saved : x)) : [saved, ...f.recipes] } });
          return saved;
        },
        deleteRecipe: (id) => { const f = get().food; set({ food: { ...f, recipes: f.recipes.filter((r) => r.id !== id) } }); },
        logRecipePortion: (id, portions, at = Date.now()) => {
          const f = get().food;
          const r = f.recipes.find((x) => x.id === id);
          if (!r) return;
          const p = recipeTotals(r, f.foods).perPortion;
          set({ food: { ...f, entries: [{ id: newId(), at, recipeId: id, name: r.name, protein: Math.round(p.protein * portions * 10) / 10, kcal: Math.round(p.kcal * portions) }, ...f.entries].sort((a, b) => b.at - a.at) } });
        },
        setFoodTargets: (targets) => set({ food: { ...get().food, targets } }),
        takeFact: (tags) => {
          const r = nextFact(get().facts, tags);
          if (r) set({ facts: r.state });
          return r?.fact ?? null;
        },
        todayFact: (day) => {
          const r = factOfDay(get().facts, day);
          if (r.state !== get().facts) set({ facts: r.state });
          return r.fact;
        },
        markBackedUp: (lastBackupAt) => set({ settings: { ...get().settings, lastBackupAt } }),
        setCheckInDays: (checkInDays) => set({ settings: { ...get().settings, checkInDays } }),
        setListenVideos: (listenVideos) => set({ settings: { ...get().settings, listenVideos } }),
        setHealthConnect: (healthConnect) => set({ settings: { ...get().settings, healthConnect } }),
        setLastUpdateCheck: (lastUpdateCheck) => set({ settings: { ...get().settings, lastUpdateCheck } }),
        setRestAlert: (restAlert) => set({ settings: { ...get().settings, restAlert } }),
        setSeenWhatsNew: (seenWhatsNew) => set({ settings: { ...get().settings, seenWhatsNew } }),
        setExerciseRest: (id, sec) => {
          const { [id]: _old, ...rest } = get().settings.restSec ?? {};
          set({ settings: { ...get().settings, restSec: sec === null ? rest : { ...rest, [id]: sec } } });
        },
        refreshGoals: (now, health) => {
          const st = get();
          const p = st.profile;
          if (!p) return { milestones: [], completed: [] };
          const cur = currentValues(p, st.bodyLogs, st.sessions, now);
          const base = st.goal && st.goal.build === p.build ? st.goal : createGoal(p, st.bodyLogs, st.sessions, now);
          let { goal, newMilestones } = advanceGoal(base, cur, now, p.measuringEnabled);
          const week = weekKey(new Date(now));
          if (base.mode === 'goal' && goal.mode === 'stay') {
            goal = { ...goal, stayWeek: week, stayWeeks: 0 }; // reached today: counting starts next week
          } else if (goal.mode === 'stay' && goal.stayWeek !== week) {
            goal = { ...goal, stayWeek: week, stayWeeks: stayStatus(goal, cur).inRange ? (goal.stayWeeks ?? 0) + 1 : 0 };
          }
          let ch = st.challenges;
          if (health) ch = { ...ch, stepDays: [...new Set([...ch.stepDays, ...health.stepDays])].sort().slice(-60) };
          // Today: within 10% of the calorie target shown (base + burned, Health Connect included)?
          const today = new Date(now);
          const eaten = dayTotals(st.food.entries, today).kcal;
          const shown = foodTargets(p, dayBurn(st.sessions, today, p.weightKg, st.customExercises, health ? { activeKcal: health.activeKcal } : null).kcal, st.food.targets, today).kcal;
          const ok = eaten > 0 && Math.abs(eaten - shown) <= shown * 0.1;
          const tk = dayKey(today);
          const kcalDays = ch.kcalDays.filter((d) => d !== tk);
          ch = { ...ch, kcalDays: (ok ? [...kcalDays, tk] : kcalDays).slice(-60) };
          const completed: ChallengeId[] = [];
          const check = (c: typeof ch, wk: string) => {
            const data = { ...appData(st), goal, challenges: c };
            const done = c.ids.filter((id) => !c.done[id] && challengeDone(id, data, wk, c.stepDays));
            completed.push(...done);
            return done.length ? { ...c, done: { ...c.done, ...Object.fromEntries(done.map((id) => [id, now])) }, total: c.total + done.length } : c;
          };
          if (ch.week !== week) {
            // Credit anything finished late last week before starting the new one.
            if (ch.week) ch = check(ch, ch.week);
            ch = { ...ch, week, done: {}, ids: pickWeek(st.facts.seed, week, { build: p.build, measuring: p.measuringEnabled, health: !!health?.canSteps }) };
          }
          ch = check(ch, week);
          const wins = newMilestones.length || completed.length ? { milestones: newMilestones, completed } : st.celebrate;
          set({ goal, challenges: ch, celebrate: wins });
          return { milestones: newMilestones, completed };
        },
        celebrate: null,
        dismissCelebrate: () => set({ celebrate: null }),
        resetGoal: (now) => {
          const st = get();
          if (st.profile) set({ goal: createGoal(st.profile, st.bodyLogs, st.sessions, now) });
        },
        rebuildForProfile: () => {
          const st = get();
          if (!st.profile) return;
          get().generateRoutineFor(st.routine?.basis.gymId ?? 'home');
          const sc = st.schedule;
          if (sc && !sc.gymDaysCustom) {
            get().setSchedule({ ...sc, gymDays: suggestGymDays(sc.days, daysPerWeek(st.profile.build, st.profile.experience)) });
          }
        },
        markWantedMore: () => {
          const a = get().active;
          if (a?.plan) set({ active: { ...a, plan: { ...a.plan, wantedMore: true } } });
        },
        discardSession: () => set({ active: null }),
        deleteSession: (id) => set({ sessions: get().sessions.filter((s) => s.id !== id) }),
        replaceAll: (d) => { set({ ...d }); if (d.schedule) effects.onScheduleChange?.(d.schedule); },
        ...((setStatus = (st) => set(st)), {}),
      }),
      {
        name: PERSIST_KEY,
        version: 2,
        migrate: (persisted) => withDefaults(persisted as AppData) as AppState,
        storage: createJSONStorage(() => storage),
        onRehydrateStorage: () => (_state, error) => {
          // Deferred: with synchronous storage this callback runs inside create(), which would
          // otherwise overwrite the status with the initial state.
          const report = (st: LoadStatus) => { void Promise.resolve().then(() => setStatus(st)); };
          if (error) keepRecoveryCopy(storage, () => report({ loaded: true, loadFailed: true }));
          else report({ loaded: true, loadFailed: false });
        },
        partialize: (s) => appData(s),
      },
    ),
  );
}
