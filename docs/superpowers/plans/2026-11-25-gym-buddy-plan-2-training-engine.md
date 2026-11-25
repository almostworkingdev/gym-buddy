# Gym Buddy — Plan 2: Training Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The app plans your training: a weekly schedule built around your work week (with optional gym-day reminders), a stable editable routine generated from your build/experience/injuries/gym, sessions prescribed at Easy / Medium / Hard / Build-up with targets that rise week to week, GPS gym suggestion, and in-workout "Machine taken", "I've still got more" and "I'm done".

**Architecture:** New pure modules in `src/domain/` (program, schedule, prescription, progression, geo) hold every rule and are unit-tested; two thin services (`location`, `reminders`) wrap Expo modules behind injectable deps; the store gains schedule/routine/targets/training state with a persisted-state migration so the owner's v1.0.0 data upgrades in place.

**Tech Stack:** As Plan 1, plus `expo-location` (version from `expo/bundledNativeModules.json`, installed with npm — `npx expo install` is blocked in this environment, see Plan 1 rulings).

**Spec:** `docs/superpowers/specs/2026-11-25-gym-buddy-design.md` (§7.2 location, §7.3, §7.4, §7.4a, §7.5)

## Global Constraints

- Everything from Plan 1's Global Constraints still applies (free, on-device, metric canonical, theme tokens only, 18+, no copyrighted images).
- Location: foreground only, read once when starting a workout or on "I'm here now"; never in the background. Denied/unavailable → just pick from the list.
- Reminders: Android only, **off by default**.
- Build-up is a **visible, knowingly chosen** option ("starts easy, gets a bit harder as you go"); never silently applied.
- Routine exercise list stays stable week to week; only the user or missing equipment/injury changes an exercise for a session.
- Persisted data from v1.0.0 must load without loss; backups from v1.0.0 must still restore. Backup `version` stays 1 (all additions optional).
- Use `npx tsc --noEmit` and `npm run lint` before declaring any task done (AGENTS.md).

## Training rules (builder's call per spec §8 — recorded here so code and tests agree)

| Build | Reps (low–high, target) | Rest | Base sets | Load step (compound / other) | Finisher |
|---|---|---|---|---|---|
| strength | 3–6, 5 | 180 s | 4 | 5 kg / 2.5 kg | — |
| muscle | 8–12, 10 | 90 s | 3 | 2.5 / 2.5 | — |
| general | 8–12, 10 | 75 s | 3 | 2.5 / 2.5 | — |
| lean | 10–15, 12 | 60 s | 3 | 2.5 / 2.5 | 10 min cardio |
| cut | 12–15, 12 | 45 s | 3 | 2.5 / 2.5 | 15 min cardio |

- Experience: beginner −1 set (min 2); advanced +1 set.
- Days per week: beginner 3; intermediate 4 (general 3); advanced 5 (general 4).
- Splits: 2 → Full A/B; 3 → Full A/B/C; 4 → Upper A, Lower A, Upper B, Lower B; 5 → Push, Pull, Legs, Upper, Lower.
- Intensity (relative to the working target): **Easy** sets −1 (min 2), load ×0.85, reps = low; **Medium** base; **Hard** sets +1, load ×1.0, reps = target, +1 exercise if time allows; **Build-up** sets +1, load per set ramps linearly from ×0.75 (first set) to ×1.05 (last set), reps = target.
- Loads round to 2.5 kg (never below 0); bodyweight exercises prescribe reps only.
- Progression after a session (strength/bodyweight exercises with a target): all prescribed sets done at ≥ target reps → weight + load step (bodyweight: reps +1, capped at range high + 5); any set below target reps → `failStreak + 1`; `failStreak` reaches 2 → weight ×0.9 (rounded), streak reset. Easy and Build-up sessions never raise targets (they aren't working-weight tests); Medium and Hard do. "Too heavy" one-tap → weight ×0.9 now, streak reset.
- First time an exercise is done (no target): target is initialised from the heaviest done set (weight, reps clamped into the build's range).
- Session sizing: estimated minutes = Σ sets × (work 45 s + rest) + 2 min per exercise + finisher. Exercises are taken from the routine day in order until the next one would exceed `targetMinutes` (default 60). Adjustment: after a finish, if done/planned sets < 0.7 on 2 of the last 3 planned sessions → `targetMinutes −10` (min 30); if "I've still got more" was used on 2 of the last 3 → `+10` (max 90).

## Review Focus

1. **Routine exercise not available at today's gym** (the other Zone branch lacks a machine) → that session uses the next available candidate for the same slot; the routine itself is unchanged. *Test: Task 4 `prescribeSession` swap case.*
2. **Location denied, switched off, or slow** → no suggestion, gym list still works, never hangs (8 s timeout). *Test: Task 6 `suggestGym` with throwing/never-resolving deps.*
3. **Upgrading from v1.0.0** (owner's installed data and old backups) → sessions/gyms/profile intact, new fields defaulted. *Test: Task 1 migration + backup round-trip of a v1.0.0 fixture.*
4. **Injury added after the routine was built** → injured exercises are swapped at prescription time. *Test: Task 4.*
5. **No target yet / partial logging** → no NaN targets; first session initialises targets; sets with null reps don't count as hit. *Test: Task 5.*

---

## File structure

```
src/domain/
  types.ts           (modify) schedule, routine, targets, training, session.plan, set.target
  migrate.ts         (create) defaults for data saved by older versions
  program.ts         (create) BUILD_PARAMS, daysPerWeek, SPLITS, SLOTS, generateRoutine, slotCandidates
  schedule.ts        (create) defaultSchedule, suggestGymDays, todayIndex, nextRoutineDay
  prescription.ts    (create) prescribeSession, estimateMinutes, buildUpFactor
  progression.ts     (create) applyProgression, lowerTarget, adjustTraining, intensityReached
  geo.ts             (create) distanceM, nearestGym
  backup.ts          (modify) validate new optional fields
src/services/
  location.ts        (create) currentPosition with timeout, injectable deps
  reminders.ts       (create) syncGymReminders
src/state/store.ts   (modify) new state + actions, persist version 2 + migrate
src/features/
  schedule/ScheduleScreen.tsx, routine/RoutineScreen.tsx (create)
  onboarding/Onboarding.tsx (modify: schedule step)
  home/HomeScreen.tsx (modify: Today card)
  workout/* (modify: intensity, GPS, planned session, Machine taken, more/done, too heavy, reveal, rest per build)
  gyms/GymEditScreen.tsx (modify: I'm here now)
src/app/schedule.tsx, src/app/routine.tsx (create)
```

---

### Task 1: Types, migration, backup compatibility

**Files:** Modify `src/domain/types.ts`, `src/domain/backup.ts`, `src/state/store.ts`; Create `src/domain/migrate.ts`; Tests `__tests__/domain/migrate.test.ts`, `__tests__/domain/backup.test.ts` (extend).

**Interfaces — Produces (`types.ts`):**
```ts
export type Intensity = 'easy' | 'medium' | 'hard' | 'buildup';
export type DayType = 'office' | 'home' | 'off';
export interface DaySchedule { type: DayType; start: string; end: string; commuteMin: number } // 'HH:MM'
export interface Schedule {
  days: DaySchedule[];               // 7 entries, index 0 = Monday
  trainPref: 'before' | 'lunch' | 'after' | 'any';
  gymDays: number[];                 // 0 = Monday, sorted
  gymDaysCustom: boolean;            // true once the user picked days themselves
  reminder: { enabled: boolean; time: string };
}
export type SlotId = string;
export interface RoutineSlot { slot: SlotId; exerciseId: string }
export interface RoutineDay { id: string; name: string; slots: RoutineSlot[]; finisherMin: number }
export interface Routine { days: RoutineDay[]; nextIndex: number; basis: { build: BuildId; experience: Experience; daysPerWeek: number } }
export interface Target { weightKg: number | null; reps: number; failStreak: number }
export interface Training { targetMinutes: number; recent: { ratio: number; wantedMore: boolean }[] } // newest first, max 3
export interface SessionPlan { routineDayId: string | null; intensity: Intensity; targetMinutes: number; plannedSets: number; endedEarly?: boolean; wantedMore?: boolean }
// SetLog gains:   target?: { weightKg: number | null; reps: number | null }
// Session gains:  plan?: SessionPlan
// AppData gains:  schedule: Schedule | null; routine: Routine | null; targets: Record<string, Target>; training: Training
```
**Produces (`migrate.ts`):** `withDefaults(d: Partial<AppData> & Pick<AppData,'version'>): AppData` — fills `schedule: null, routine: null, targets: {}, training: { targetMinutes: 60, recent: [] }` where missing. Store persist gets `version: 2` and `migrate: (s) => withDefaults(s)`; `parseBackup` returns `withDefaults(data)`.

- [ ] **Step 1: Failing tests:** `withDefaults(v1Fixture)` keeps sessions/gyms/profile deep-equal and adds the four defaults; a v1.0.0 backup string (fixture copied from Plan 1's backup test) parses `ok` with defaults; a backup with a full schedule/routine/targets round-trips; a backup with `schedule.days: 'x'` → `invalid`; store test: persisted v1 state (no `version` 2 fields) rehydrates with `training.targetMinutes === 60`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS; typecheck.
- [ ] **Step 5:** Commit `feat(data): plan-2 state shape with v1 migration`.

### Task 2: Program — build parameters, splits, routine generation

**Files:** Create `src/domain/program.ts`, `__tests__/domain/program.test.ts`.

**Interfaces — Produces:**
- `BUILD_PARAMS: Record<BuildId, { repLow: number; repHigh: number; repTarget: number; restSec: number; baseSets: number; stepCompound: number; stepOther: number; finisherMin: number }>` (values from the Training rules table).
- `setsFor(build: BuildId, experience: Experience): number`, `daysPerWeek(build, experience): number`.
- `SLOTS: Record<SlotId, { name: string; candidates: string[]; compound: boolean }>` — slots at least: `squat, hinge, lunge, h_push, incline_push, v_push, h_pull, v_pull, quad_iso, ham_iso, glutes, calves, chest_iso, side_delt, rear_delt, biceps, triceps, core`. Candidates are catalog ids in preference order and **every slot ends with a no-equipment option** (so Home always resolves).
- `SPLITS: Record<number, { name: string; slots: SlotId[] }[]>` for 2–5 days per the Training rules; each day lists 6–8 slots in priority order (compounds first).
- `resolveSlot(slot: SlotId, preferred: string | null, gym: Gym, injuries: InjuryId[], custom: Exercise[]): string | null` — `preferred` if available, else first available candidate.
- `generateRoutine(profile: Profile, gym: Gym, custom: Exercise[]): Routine` — split from `daysPerWeek`, each slot resolved against the gym; `finisherMin` from build; ids via `newId()`.

- [ ] **Step 1: Failing tests:**
  - `BUILD_PARAMS.strength.restSec === 180`; `setsFor('muscle','beginner') === 2`; `setsFor('strength','advanced') === 5`.
  - `daysPerWeek('general','intermediate') === 3`; `daysPerWeek('muscle','advanced') === 5`.
  - Every slot candidate id exists in `EXERCISES`; every slot's last candidate has `equipment: []`.
  - `generateRoutine(beginnerMuscle, fullGym)` → 3 days named "Full body A/B/C", each with ≥ 6 slots, all exerciseIds resolvable; with `HOME_GYM` every exerciseId has no equipment; with injuries `['knee']` no exercise has `avoidWith` including knee.
  - Cut build → `finisherMin === 15`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat(domain): program rules and routine generation`.

### Task 3: Schedule

**Files:** Create `src/domain/schedule.ts`, `__tests__/domain/schedule.test.ts`.

**Interfaces — Produces:**
- `defaultSchedule(): Schedule` — Mon–Fri `home` 08:00–17:00, Sat/Sun `off`, `trainPref 'after'`, `gymDays []`, `gymDaysCustom false`, reminder `{ enabled: false, time: '17:30' }`.
- `suggestGymDays(days: DaySchedule[], count: number): number[]` — exhaustive search over all `count`-subsets of 0..6; score = −10 per office day − 6 per adjacent pair (Sun–Mon counts as adjacent) + 1 per off/home day; ties → lexicographically smallest. Algorithm is fixed by the tests below.
- `weekdayIndex(d: Date): number` (Mon = 0).
- `nextRoutineDay(routine: Routine): RoutineDay`.

- [ ] **Step 1: Failing tests:**
  - Owner's week (Mon & Wed office, others home/off), count 3 → `[1, 3, 5]` (Tue, Thu, Sat).
  - All home, count 3 → `[0, 2, 4]`.
  - Count 5 with Mon/Wed office → contains no office day only if possible (here 5 non-office days exist → `[1, 3, 4, 5, 6]` minimises adjacency among non-office days; assert no office day present).
  - Count 7 → all days. `weekdayIndex(new Date('2026-11-23'))` (a Monday) `=== 0`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(domain): schedule and gym-day suggestion`.

### Task 4: Prescription

**Files:** Create `src/domain/prescription.ts`, `__tests__/domain/prescription.test.ts`.

**Interfaces — Consumes:** Task 2 (`BUILD_PARAMS`, `setsFor`, `resolveSlot`, `SLOTS`), Plan 1 `emptySet`, `getExercise`.
**Produces:**
- `roundLoad(kg: number): number` (nearest 2.5, ≥ 0).
- `buildUpFactor(setIndex: number, setCount: number): number` — 0.75 → 1.05 linear; single set → 1.05.
- `estimateMinutes(logs: ExerciseLog[], restSec: number, finisherMin: number): number`.
- `prescribeSession(args: { day: RoutineDay; gym: Gym; profile: Profile; intensity: Intensity; targets: Record<string, Target>; training: Training; custom: Exercise[] }): { exercises: ExerciseLog[]; plannedSets: number; swaps: { from: string; to: string }[] }` — resolves each slot for this gym/injuries (recording swaps), applies intensity to set count / load / reps, pre-fills `set.target` and `weightKg/reps` from the target (null weight when no target), adds the cardio finisher (first available cardio exercise, `durationSec = finisherMin*60`) when `finisherMin > 0`, and trims to `training.targetMinutes` (Hard may add one extra slot if under time).

- [ ] **Step 1: Failing tests:**
  - Medium, muscle intermediate, target bench 60×10 → bench has 3 sets each prefilled 60 kg × 10.
  - Easy → 2 sets at 50 kg (60×0.85=51 → 50) × 8 reps.
  - Build-up with 4 sets on a 100 kg target → weights `[75, 85, 95, 105]`.
  - No target → weightKg null, reps = target reps, no NaN anywhere (`JSON.stringify` contains no `NaN`/`null` reps).
  - Routine day with `back_squat` at a gym without a rack → exercise becomes the next candidate (`leg_press`), `swaps` lists it; the input day object is unchanged (Review Focus 1).
  - Profile with knee injury → no prescribed exercise has `avoidWith` knee (Review Focus 4).
  - `training.targetMinutes = 30` → `estimateMinutes(result) <= 30 + one exercise's minutes`, and at least 2 exercises.
  - Cut build → last log is a cardio exercise with `durationSec === 900`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(domain): session prescription with four intensities`.

### Task 5: Progression and session reveal

**Files:** Create `src/domain/progression.ts`, `__tests__/domain/progression.test.ts`.

**Interfaces — Produces:**
- `applyProgression(session: Session, targets: Record<string, Target>, build: BuildId, custom: Exercise[]): Record<string, Target>` (rules in the Training rules section).
- `lowerTarget(t: Target): Target` (×0.9 rounded, streak 0; bodyweight: reps −1 min 1).
- `adjustTraining(training: Training, plan: SessionPlan, setsDone: number): Training`.
- `intensityReached(session: Session): { startFactor: number; endFactor: number } | null` — for Build-up sessions: first and last done set's weight ÷ target weight, across strength sets with targets; null otherwise.
- `SessionSummary` gains `buildUp?: { startFactor: number; endFactor: number }` (set by `summarizeSession` via `intensityReached`).

- [ ] **Step 1: Failing tests:**
  - Medium session, bench target 60×10, three done sets 60×10 → target 62.5×10.
  - Squat (compound, strength build) all hit → +5.
  - One set at 8 reps → weight unchanged, `failStreak 1`; again next session → weight 54 → rounds 55, streak 0.
  - Easy or Build-up session all hit → target unchanged.
  - First-time exercise, sets 50×12 and 55×9 (muscle build) → target `{ weightKg: 55, reps: 10 }` (reps clamped into 8–12, then target reps).
  - Sets with null reps never count as hit and never produce NaN (Review Focus 5).
  - `adjustTraining`: two of last three ratios < 0.7 → 50; two wantedMore → 70; bounds 30/90.
  - `intensityReached` on a Build-up session with done weights 75 → 105 on a 100 target → `{ startFactor: 0.75, endFactor: 1.05 }`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(domain): progression, session sizing, build-up reveal`.

### Task 6: Geo, location and reminder services

**Files:** Create `src/domain/geo.ts`, `src/services/location.ts`, `src/services/reminders.ts`; tests `__tests__/domain/geo.test.ts`, `__tests__/services/location.test.ts`, `__tests__/services/reminders.test.ts`. Modify `app.json` (expo-location plugin with a plain-language permission message; Android foreground only).

**Interfaces — Produces:**
- `distanceM(a: {lat,lng}, b: {lat,lng}): number` (haversine); `nearestGym(pos, gyms: Gym[], maxM = 200): Gym | null` (ignores gyms without location).
- `currentPosition(deps?: LocationDeps, timeoutMs = 8000): Promise<{lat:number; lng:number} | null>` — requests foreground permission, reads one position at balanced accuracy, `null` on denial, error or timeout. `suggestGym(gyms, deps?) = nearestGym(await currentPosition(deps), gyms)`.
- `syncGymReminders(schedule: Schedule, deps?: ReminderDeps): Promise<number>` — cancels all scheduled notifications with `data.kind === 'gym-reminder'`, then (if enabled, Android) schedules one WEEKLY trigger per gym day at `reminder.time` with body "Gym today — after {end}?" (or "Gym day today 💪" when trainPref isn't 'after'); returns number scheduled.

- [ ] **Step 1: Failing tests:** Cape Town points ~150 m apart → `nearestGym` returns that gym; 300 m → null; gym without location ignored. `currentPosition` returns null when permission denied, when the position call throws, and when it never resolves (fake timers, 8 s) — Review Focus 2. `syncGymReminders` with gymDays `[1,3,5]` enabled → cancels old ones, schedules 3 with weekdays Tue/Thu/Sat in expo's numbering (Sunday = 1 → Tue = 3, Thu = 5, Sat = 7); disabled → schedules 0.
- [ ] **Step 2:** FAIL. **Step 3:** Install `expo-location` (bundled version) with npm; implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(services): gym location suggestion and gym-day reminders`.

### Task 7: Store wiring

**Files:** Modify `src/state/store.ts`, `__tests__/state/store.test.ts`.

**Interfaces — Produces (actions):**
`setSchedule(s: Schedule)`, `generateRoutineFor(gymId: string)`, `updateRoutineDay(day: RoutineDay)`, `startPlannedSession(gymId: string, intensity: Intensity, now: number): { swaps: {from:string;to:string}[] }` (uses `nextRoutineDay` + `prescribeSession`, sets `active.plan`), `lowerExerciseTarget(exerciseId: string)`, `markWantedMore()`, and `finishSession(now, { endedEarly?: boolean })` now also: applies `applyProgression` (planned sessions only), `adjustTraining`, advances `routine.nextIndex` when the finished session came from the routine. `setSchedule` triggers `syncGymReminders` via an injected side-effect hook (no-op in tests).

- [ ] **Step 1: Failing tests:** `startPlannedSession` creates `active` with `plan.intensity`, prefilled sets, and `firstSetAt` undefined; finishing a planned Medium session where all sets hit raises the target and advances `nextIndex` (wraps at the end); finishing a freestyle session changes neither; `finishSession(now, { endedEarly: true })` stores `plan.endedEarly`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat(state): schedule, routine, targets and planned sessions`.

### Task 8: Screens — schedule, routine, onboarding step, home "Today"

UI task (follow `anthropic-skills:frontend-ui-engineering`; theme tokens only).

**Files:** Create `src/features/schedule/ScheduleScreen.tsx`, `src/features/routine/RoutineScreen.tsx`, `src/app/schedule.tsx`, `src/app/routine.tsx`; Modify Onboarding, HomeScreen, ProfileScreen; tests `__tests__/screens/plan2.test.tsx`.

Behaviour:
- **Schedule screen:** 7 day rows (Mon–Sun): type chips Office / Home / Day off, start–end times (HH:MM text fields with validation), commute minutes on office days; "When do you like to train?" chips; gym-day toggles per day with a "Suggest for me" button (`suggestGymDays(days, daysPerWeek(...))`) — suggested days visibly marked; reminder toggle + time (Android; hidden on web) — turning it on asks notification permission here (also fixes Plan 1 deferred minor 12 for users who enable it).
- **Onboarding:** new step "Your week" after "Anything sore?" (same component as the schedule screen body); finishing onboarding generates the routine for Home gym and suggests gym days.
- **Existing users (owner):** Home shows a "Plan your week" card when `schedule === null`, leading to the schedule screen, then routine generation for their most-used gym.
- **Routine screen:** each routine day as a card with its exercises; tap an exercise → choose from that slot's available candidates or any library exercise (replace), reorder ↑/↓, remove, add; "Rebuild routine" with confirm (re-runs `generateRoutine`).
- **Home "Today" card:** on a gym day: "Today: Upper A · 6 exercises · ~55 min" + Start; on a rest day: "Rest day — recovery is where muscle grows" + "Train anyway". Week ring target = number of gym days.
- **Profile:** links to "Your week" and "Your routine".

- [ ] **Step 1: Failing tests:** Suggest button on the owner's week selects Tue/Thu/Sat; Home shows "Plan your week" when schedule is null and "Today: …" on a gym day; Routine screen replacing an exercise updates the store's routine; onboarding completion creates a routine.
- [ ] **Step 2–4:** FAIL → implement → PASS; typecheck + lint.
- [ ] **Step 5:** Commit `feat(app): your week, your routine, today card`.

### Task 9: Screens — starting and running a planned workout

UI task.

**Files:** Modify `WorkoutSetup.tsx`, `ActiveWorkout.tsx`, `SetRow.tsx`, `SummaryScreen.tsx`, `GymEditScreen.tsx`; Create `src/features/workout/MachineTakenSheet.tsx`, `src/features/workout/IntensityPicker.tsx`; tests `__tests__/screens/plan2-workout.test.tsx`.

Behaviour:
- **Gym edit:** "I'm here now" button saves current position (shows "Location saved ✓" or a plain message when unavailable).
- **Setup:** gym list with a top suggestion banner "Looks like you're at {gym}" when `suggestGym` finds one (non-blocking; list usable immediately). Then **intensity picker**: four cards — Easy, Medium, Hard, Build-up ("Starts easy, gets a bit harder as you go") — plus "Blank workout (freestyle)". Choosing an intensity calls `startPlannedSession`; any swaps are shown ("Leg press instead of squat — no rack here"). Then the existing "Getting set up" screen.
- **Active:** sets show prefilled targets (target hint "target 62.5 × 10" under the row); rest uses `BUILD_PARAMS[build].restSec` (planned and freestyle); exercise card menu: **Machine taken** → sheet with Swap (slot candidates + `alternatives`, available here), Do something else first (moves this exercise after the next one), Wait (pauses clock and closes sheet); **Too heavy** → `lowerExerciseTarget` and re-fills remaining undone sets of that exercise. Footer actions: **I've still got more** (add next unused slot exercise from the routine day or open the picker; calls `markWantedMore`) and **I'm done** (confirm → `finishSession(now, { endedEarly: true })`).
- **Summary:** Build-up reveal card when `summary.buildUp` exists: "You started on easy (75%) and finished at hard effort (105%) 🔥".

- [ ] **Step 1: Failing tests:** picking Medium creates a session prefilled from targets; Machine taken → Swap replaces the exercise with an available alternative and keeps logged sets of other exercises; "Do something else first" moves it one place later; I'm done stores `endedEarly`; Build-up summary shows the reveal text.
- [ ] **Step 2–4:** FAIL → implement → PASS; typecheck + lint.
- [ ] **Step 5:** Visual pass: web export + Playwright tour extended to schedule, routine, intensity picker, machine-taken sheet, reveal; review screenshots; fix off-system UI.
- [ ] **Step 6:** Commit `feat(app): planned workouts, machine taken, more/done, build-up reveal`.

### Task 10: Plan 1 follow-ups (deferred minors)

**Files:** as listed per item; tests alongside existing suites.

Each item gets a failing test first where behaviour is testable:
1. `parseBackup` rejects unknown equipment ids (`invalid`); render guards `EQUIPMENT[q]?.`.
2. Restore read error shows the `not_json` message (not silent).
3. Backup with `kind` but no numeric `version` → `invalid`.
4. Finishing with 0 sets ticked offers "Discard instead?"; empty sessions are not counted toward the week ring.
5. `openedAt` resets when the first exercise is picked (setup time no longer includes abandoned waiting).
6. `weightText` shows up to 2 decimals (61.25 kg).
7. NumberField compares with tolerance 1e-6 before reformatting.
8. Set-number remove exposes an accessibility action "Remove set".
9. Profile body-weight field ignores empty input without blanking (keeps showing stored value on blur).
10. Module-level `EMPTY` constants for selector fallbacks.
11. Deleting a gym asks for confirmation.
12. (Covered for reminder users in Task 8; also request notification permission on the first "Start first set" instead of the first ticked set.)

- [ ] Steps: test → FAIL → fix → PASS per item; commit `fix: plan-1 follow-ups`.

### Task 11: Release 1.1.0

- [ ] `app.json` version `1.1.0`, `android.versionCode` 2. Run full `npm test`, `npx tsc --noEmit`, `npm run lint` → all pass.
- [ ] Build with `npm run apk` (Gradle-only retry on HTTP 429), verify with `apksigner verify --print-certs` (same SHA-256 as 1.0.0: `32:C0:9E:46:…:0D:25:FA`) so it installs over 1.0.0 without losing data.
- [ ] Final whole-branch review → fix Important+ → merge to `main`, push, send APK.
