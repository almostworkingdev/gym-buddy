# Gym Buddy — Plan 1: Foundation & Core Logging Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A beautiful, installable Android app in which a user onboards (18+, profile, build), sets up gyms with equipment, logs a workout (strength + cardio) with a setup screen, pause, and rest timer, reviews history, and backs up / restores their data.

**Architecture:** Expo (React Native, TypeScript) with expo-router. All business logic lives in pure, unit-tested functions under `src/domain/`; a single Zustand store (`src/state/store.ts`) holds `AppData` and persists it through `expo-sqlite/kv-store`. Screens in `app/` are thin and compose components from `src/ui/`, which read all colours/spacing/type from `src/ui/theme.ts`.

**Tech Stack:** Expo SDK 58, expo-router, TypeScript (strict), Zustand, expo-sqlite (kv-store), expo-notifications, expo-keep-awake, expo-haptics, expo-sharing, expo-document-picker, expo-file-system, react-native-svg, react-native-reanimated, @expo-google-fonts, jest-expo + @testing-library/react-native.

**Spec:** `docs/superpowers/specs/2026-11-25-gym-buddy-design.md`

## Plan series (this is Plan 1 of 6)

1. **Foundation & core logging** (this plan) → signed APK the owner can use daily.
2. Training engine: builds' programming, editable weekly routine, 4 intensities incl. Build-up, week-to-week progression, schedule + gym-day reminders, Machine taken / I've still got more / I'm done, GPS gym detection.
3. Progress & check-ins: body weight, measurements, Navy body fat, photos, strength charts, streaks, weekly/fortnightly check-ins.
4. Content: original illustrations for every equipment item & exercise; ~1,000 facts with per-device shuffle.
5. Release: privacy policy page, Support button, GitHub Release, Play-readiness.
6. Web build for iPhone (spec §6 limitations).

## Global Constraints

- Free: no paywall, ads, subscription, account, or server. No network calls in Plan 1.
- All data on-device. Android Auto Backup must remain enabled (`allowBackup` true).
- Age gate: 18+, checked at setup.
- Units: store canonical **kg / cm / km / seconds**; default display metric; imperial (lb, in, mi) selectable. Conversion happens only at display/input.
- Theme: dark default; light and system selectable.
- No copyrighted images (no branded machine photos, no gym logos, no photos of real people).
- Large touch targets (≥ 48dp), minimal typing; the app addresses the user by name.
- Disclaimer at setup: not medical advice; see a doctor if you have conditions.
- "Beautiful" is a requirement: every screen uses `src/ui` components and theme tokens only — no ad-hoc colours or font sizes in screens. Use the `anthropic-skills:frontend-ui-engineering` skill when building UI tasks.
- Dependencies are added with `npx expo install <pkg>` (SDK-matched versions), never pinned by hand.
- Android SDK: `ANDROID_HOME=/opt/android-sdk`.

## Review Focus

1. **Comma decimals and junk in number fields** ("62,5", "", "abc", "-5") → parsed to a number or `null`, never `NaN` in totals/charts. *Test: Task 3 `parseDecimal`, Task 6 `summarizeSession` ignores null sets.*
2. **App killed or phone call mid-workout** → reopening restores the active session with correct elapsed training time, because time is derived from timestamps, not counters. *Test: Task 6 `trainingMs` across simulated restart; Task 4 store rehydrates `active`.*
3. **Importing a bad backup** (corrupt JSON, another app's file, a newer `version`) → rejected with a plain message; existing data untouched. *Test: Task 9.*
4. **Switching kg↔lb after logging** → history shows converted values; no double conversion; stored values unchanged. *Test: Task 3 round-trip; Task 4 `setUnits` leaves sessions byte-identical.*
5. **Rest timer while screen locked / app backgrounded** → alert still fires once (scheduled local notification); returning early cancels it, no duplicate. *Test: Task 7 `restTimer` schedule/cancel calls.*

---

## File structure

```
gym-buddy/
  app/                         # expo-router screens (thin)
    _layout.tsx                # fonts, theme provider, onboarding redirect
    onboarding/{index,profile,build}.tsx
    (tabs)/_layout.tsx         # Home, Workout, History, Profile tabs
    (tabs)/index.tsx           # Home
    (tabs)/history.tsx
    (tabs)/profile.tsx         # profile, settings, gyms link, backup
    gyms/{index,[id]}.tsx
    workout/{setup,active,summary,add-exercise}.tsx
  src/
    domain/
      types.ts                 # all shared types (Task 3)
      units.ts                 # parse + convert (Task 3)
      body.ts                  # age, BMI, build suggestion (Task 5)
      catalog.ts               # equipment + exercises data (Task 5)
      gyms.ts                  # availability filtering (Task 5)
      session.ts               # session reducer + summary (Task 6)
      backup.ts                # serialize/validate (Task 9)
    state/store.ts             # Zustand store + persistence (Task 4)
    ui/
      theme.ts                 # tokens (Task 2)
      ThemeProvider.tsx
      components/*.tsx         # Screen, Card, Button, Chip, NumberField, StatTile, ...
    services/{restTimer,haptics}.ts   # notification + vibration side effects (Task 7)
  __tests__/...                # mirrors src/
  docs/release-key.md          # keystore backup instructions (Task 10)
```

---

### Task 1: Project scaffold, test runner, first APK

**Files:**
- Create: whole Expo project at `/home/user/gym-buddy` (spec stays in `docs/`), `__tests__/smoke.test.tsx`
- Delete: abandoned Kotlin scaffold `/home/user/GymBuddy`

**Interfaces:**
- Produces: `npm test` (jest-expo), `npm run typecheck` (`tsc --noEmit`), `npm run lint`, `npm run apk` (prebuild + `assembleRelease`).

- [ ] **Step 1:** `git init` in `/home/user/gym-buddy`; create the app in a temp dir with `npx create-expo-app@latest --template default` (SDK 58, TypeScript, expo-router) and move its files into the repo root alongside `docs/`. Run `npm run reset-project` (or delete the example screens) so only an empty `app/_layout.tsx` + `app/index.tsx` remain. `app.json`: name "Gym Buddy", slug `gym-buddy`, `android.package` `com.gymbuddy.app`, `userInterfaceStyle` `automatic`, `android.allowBackup` true. Add `.gitignore` entries `android/`, `ios/`, `*.keystore`.
- [ ] **Step 2:** `npx expo install jest-expo jest @testing-library/react-native @types/jest`; add `"test": "jest"`, `"typecheck": "tsc --noEmit"`, jest preset `jest-expo`. Enable `"strict": true`.
- [ ] **Step 3: Write the smoke test** `__tests__/smoke.test.tsx`: renders `app/index.tsx` and `expect(screen.getByText('Gym Buddy')).toBeTruthy()`.
- [ ] **Step 4:** Run `npm test` → FAIL (text missing). Make `app/index.tsx` render "Gym Buddy". Run → PASS. `npm run typecheck` → no errors.
- [ ] **Step 5:** Add script `"apk": "expo prebuild -p android --clean && cd android && ./gradlew assembleRelease"`. Run with `ANDROID_HOME=/opt/android-sdk`. Expected: `android/app/build/outputs/apk/release/app-release.apk` exists (debug-signed by Expo's default config at this stage).
- [ ] **Step 6:** `rm -rf /home/user/GymBuddy`. Commit `chore: scaffold Expo app with tests and APK build`.

### Task 2: Design system

**Files:**
- Create: `src/ui/theme.ts`, `src/ui/ThemeProvider.tsx`, `src/ui/components/{Screen,Card,Button,Chip,NumberField,StatTile,SectionHeader,ProgressRing,EmptyState}.tsx`, `__tests__/ui/theme.test.ts`, `__tests__/ui/components.test.tsx`
- Modify: `app/_layout.tsx` (load fonts, wrap in `ThemeProvider`)

**Interfaces:**
- Produces:
  - `type ThemeMode = 'dark'|'light'|'system'`
  - `interface Theme { dark: boolean; color: { bg, surface, surfaceRaised, border, text, textMuted, primary, onPrimary, accent, success, warning, danger }: string; space: (n: number) => number /* 4dp grid */; radius: { sm: 8; md: 14; lg: 22; pill: 999 }; font: { display, heading, body, mono }: string; type: Record<'display'|'h1'|'h2'|'body'|'label'|'number', TextStyle> }`
  - `darkTheme`, `lightTheme`, `useTheme(): Theme`, `ThemeProvider({ mode })`
  - `contrastRatio(fg: string, bg: string): number`
  - Components: `Button({ label, onPress, variant: 'primary'|'secondary'|'ghost'|'danger', size?: 'md'|'lg', icon? })`, `NumberField({ value: number|null, onChange(v: number|null), unit, step, accessibilityLabel })` (big − / + steppers around a numeric input, uses `parseDecimal` from Task 3 — implement Task 3's `parseDecimal` first if needed), `StatTile({ label, value, delta? })`, `ProgressRing({ progress: 0..1, size, label })`, `Card`, `Chip({ label, selected, onPress })`, `Screen({ title?, children, scroll? })`, `SectionHeader`, `EmptyState({ title, body, action? })`.

Visual direction (my call, recorded so every task matches): energetic but calm — near-black `bg` (#0E0F12) with layered surfaces, one warm primary (#FF6B35, the app icon orange) and a cool accent (#4CC9F0) for data; heading font **Space Grotesk**, body **Inter**, tabular numerals for all numbers; generous spacing, rounded cards, subtle press animations (Reanimated scale 0.97). Light theme mirrors it on warm off-white.

- [ ] **Step 1: Write failing tests** `theme.test.ts`:
  - `it('text and textMuted meet WCAG AA on bg and surface in both themes')` → `contrastRatio(t.color.text, t.color.bg) >= 4.5`, same for `textMuted`, `surface`, both themes.
  - `it('onPrimary on primary meets 4.5')`.
  - `it('space is a 4dp grid')` → `space(3) === 12`.
  `components.test.tsx`: `NumberField` pressing "+" with `value 60, step 2.5` calls `onChange(62.5)`; typing "62,5" calls `onChange(62.5)`; typing "abc" calls `onChange(null)`; `Button` has `accessibilityRole 'button'` and min height ≥ 48.
- [ ] **Step 2:** `npm test -- ui` → FAIL.
- [ ] **Step 3:** Implement theme + components. `npx expo install @expo-google-fonts/space-grotesk @expo-google-fonts/inter expo-font react-native-reanimated react-native-svg`.
- [ ] **Step 4:** `npm test -- ui` → PASS; typecheck clean.
- [ ] **Step 5:** Temporarily render a `/dev/gallery` screen with every component in both themes; `npx expo export -p web`, serve `dist/`, screenshot with Playwright at 412×915 in dark and light; review visually and fix spacing/contrast issues. Delete nothing — keep the gallery route behind `__DEV__`.
- [ ] **Step 6:** Commit `feat(ui): theme tokens and core components`.

### Task 3: Domain types and units

**Files:**
- Create: `src/domain/types.ts`, `src/domain/units.ts`, `__tests__/domain/units.test.ts`

**Interfaces — Produces (`types.ts`):**
```ts
export type Sex = 'male' | 'female';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type BuildId = 'cut' | 'lean' | 'muscle' | 'strength' | 'general';
export type InjuryId = 'knee' | 'lower_back' | 'shoulder' | 'wrist' | 'elbow' | 'neck' | 'hip' | 'ankle';
export type EquipmentId = 'barbell_rack' | 'barbell' | 'dumbbells' | 'bench' | 'adjustable_bench' | 'cable_machine'
  | 'smith_machine' | 'leg_press' | 'lat_pulldown' | 'seated_row' | 'leg_extension' | 'leg_curl'
  | 'pec_deck' | 'pullup_bar' | 'dip_station' | 'kettlebells' | 'ez_bar'
  | 'treadmill' | 'bike' | 'rower' | 'elliptical' | 'stair_climber';
export type Muscle = 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'core' | 'cardio';
export type Units = 'metric' | 'imperial';

export interface Profile { name: string; dob: string /* YYYY-MM-DD */; sex: Sex; heightCm: number; weightKg: number;
  experience: Experience; injuries: InjuryId[]; build: BuildId; measuringEnabled: boolean; }
export interface Settings { units: Units; theme: 'dark' | 'light' | 'system'; }
export interface Gym { id: string; name: string; equipment: EquipmentId[]; isHome: boolean; location?: { lat: number; lng: number }; }
export interface Exercise { id: string; name: string; kind: 'strength' | 'bodyweight' | 'cardio'; muscles: Muscle[];
  equipment: EquipmentId[] /* all required */; avoidWith: InjuryId[]; alternatives: string[]; howTo: string[]; custom?: boolean; }
export interface SetLog { id: string; weightKg: number | null; reps: number | null;
  durationSec: number | null; distanceKm: number | null; level: number | null; done: boolean; completedAt?: number; }
export interface ExerciseLog { id: string; exerciseId: string; sets: SetLog[]; }
export interface Pause { start: number; end?: number; }
export interface Session { id: string; gymId: string; openedAt: number; firstSetAt?: number; pauses: Pause[];
  finishedAt?: number; exercises: ExerciseLog[]; }
export interface PR { exerciseId: string; kind: 'weight' | 'e1rm' | 'duration' | 'distance'; value: number; }
export interface SessionSummary { trainingMs: number; setupAndPauseMs: number; volumeKg: number; setsDone: number; prs: PR[]; }
export interface AppData { version: 1; profile: Profile | null; settings: Settings; gyms: Gym[];
  sessions: Session[] /* finished, newest first */; active: Session | null; customExercises: Exercise[]; }
export const emptyAppData: AppData; // settings { units: 'metric', theme: 'dark' }, everything else empty/null
```

**Produces (`units.ts`):** `parseDecimal(text: string): number | null` (accepts `,` or `.`; rejects negatives, empty, non-numeric, non-finite), `kgToLb(kg)`, `lbToKg(lb)`, `cmToIn`, `inToCm`, `kmToMi`, `miToKm`, `displayWeight(kg: number, units: Units): string` (1 decimal max, trailing `.0` dropped, with unit suffix), `inputWeightToKg(value: number, units: Units): number`, `newId(): string`.

- [ ] **Step 1: Write failing tests:** `parseDecimal('62,5') === 62.5`; `parseDecimal('62.5') === 62.5`; `parseDecimal('') === null`; `parseDecimal('abc') === null`; `parseDecimal('-5') === null`; `parseDecimal('1e400') === null`; `displayWeight(100, 'imperial') === '220.5 lb'`; `displayWeight(60, 'metric') === '60 kg'`; round-trip `inputWeightToKg(kgToLb(82.5), 'imperial')` within 1e-9 of `82.5`; `newId()` returns distinct strings over 1,000 calls.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(domain): types and unit handling`.

### Task 4: Store and persistence

**Files:**
- Create: `src/state/store.ts`, `src/state/storage.ts`, `__tests__/state/store.test.ts`

**Interfaces:**
- Consumes: `AppData`, `emptyAppData`, session functions from Task 6 (actions delegate to them — write Task 6 before wiring workout actions, or stub and fill after).
- Produces: `useAppStore` (Zustand + `persist`) with state `AppData` and actions:
  `completeOnboarding(p: Profile)`, `updateProfile(patch: Partial<Profile>)`, `setUnits(u: Units)`, `setTheme(t: Settings['theme'])`,
  `upsertGym(g: Gym)`, `deleteGym(id: string)`, `addCustomExercise(e: Exercise)`,
  `startSession(gymId: string)`, `dispatchSession(a: SessionAction)`, `finishSession(now: number): SessionSummary`, `discardSession()`,
  `deleteSession(id: string)`, `replaceAll(d: AppData)`.
  `storage.ts` exports `kvStorage: StateStorage` backed by `expo-sqlite/kv-store`; persist key `gym-buddy-v1`; `partialize` persists only `AppData` fields.

- [ ] **Step 1: Write failing tests** (use an in-memory `StateStorage` in tests):
  - `completeOnboarding` sets `profile`.
  - `setUnits('imperial')` leaves `JSON.stringify(state.sessions)` identical to before (Review Focus 4).
  - `startSession` then a fresh store rehydrated from the same storage has the same `active` (Review Focus 2).
  - `finishSession` moves `active` to `sessions[0]`, sets `active` null, returns a summary.
  - `deleteGym` of a gym used by past sessions keeps those sessions.
- [ ] **Step 2:** FAIL. **Step 3:** `npx expo install zustand expo-sqlite`; implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(state): persisted app store`.

### Task 5: Body maths, catalog, gyms

**Files:**
- Create: `src/domain/body.ts`, `src/domain/catalog.ts`, `src/domain/gyms.ts`, tests for each.

**Interfaces — Produces:**
- `ageOn(dob: string, today: Date): number`, `isAdult(dob: string, today: Date): boolean` (≥ 18), `bmi(weightKg, heightCm): number` (1 decimal), `bmiCategory(bmi): 'under' | 'healthy' | 'over' | 'obese'` (WHO cut-offs 18.5 / 25 / 30), `suggestBuild(p: Pick<Profile,'weightKg'|'heightCm'|'experience'>): BuildId` — under → `muscle`; healthy → beginner `general`, otherwise `muscle`; over/obese → `cut`.
- `BUILDS: Record<BuildId, { name: string; blurb: string }>` with names from spec §7.1 ("Lose fat (Cut)", "Lean & toned", "Build muscle", "Get stronger", "General fitness").
- `EQUIPMENT: Record<EquipmentId, { name: string; howTo: string[] }>` (every `EquipmentId`), `EXERCISES: Exercise[]` (≥ 45: compound + isolation per muscle, bodyweight home options incl. push-up, squat, lunge, plank, glute bridge, burpee, and cardio entries for each cardio machine plus "Run outside", "Jump rope"), `getExercise(id, custom: Exercise[]): Exercise | undefined`.
- `INJURIES: Record<InjuryId, string>` display names.
- `HOME_GYM: Gym` (`id 'home'`, `isHome true`, `equipment []`), `FULL_GYM_EQUIPMENT: EquipmentId[]` (all).
- `availableExercises(gym: Gym, injuries: InjuryId[], custom: Exercise[]): Exercise[]` — exercise allowed iff every required equipment is in the gym and no `avoidWith` overlaps injuries; custom exercises always allowed.

- [ ] **Step 1: Write failing tests:**
  - `isAdult('2008-11-26', new Date('2026-11-25')) === false`; `isAdult('2008-11-25', new Date('2026-11-25')) === true`.
  - `bmi(80, 180) === 24.7`; `bmiCategory(24.7) === 'healthy'`; `suggestBuild({weightKg: 95, heightCm: 175, experience: 'beginner'}) === 'cut'`.
  - Catalog integrity: every exercise's `equipment` ids exist in `EQUIPMENT`; every `alternatives` id exists in `EXERCISES`; ids unique; every exercise has ≥ 2 `howTo` lines; every muscle except `cardio` has ≥ 1 bodyweight exercise with `equipment: []`.
  - `availableExercises(HOME_GYM, [], [])` contains only `equipment.length === 0` exercises and is non-empty; with `['knee']` excludes every exercise whose `avoidWith` includes `knee`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat(domain): body maths, exercise catalog, gym filtering`.

### Task 6: Session engine (pure)

**Files:**
- Create: `src/domain/session.ts`, `__tests__/domain/session.test.ts`

**Interfaces — Produces:**
```ts
export type SessionAction =
  | { type: 'startFirstSet'; now: number }
  | { type: 'pause'; now: number } | { type: 'resume'; now: number }
  | { type: 'addExercise'; exerciseId: string }
  | { type: 'removeExercise'; logId: string }
  | { type: 'moveExercise'; logId: string; toIndex: number }
  | { type: 'addSet'; logId: string }                       // copies previous set's values, done=false
  | { type: 'updateSet'; logId: string; setId: string; patch: Partial<Omit<SetLog,'id'>> }
  | { type: 'toggleSetDone'; logId: string; setId: string; now: number }
  | { type: 'removeSet'; logId: string; setId: string };
export function createSession(gymId: string, now: number): Session;
export function reduceSession(s: Session, a: SessionAction): Session;
export function isPaused(s: Session): boolean;
export function trainingMs(s: Session, now: number): number;   // from firstSetAt to (finishedAt ?? now) minus pauses; 0 before firstSetAt
export function e1rm(weightKg: number, reps: number): number;  // Epley w*(1+reps/30); reps===1 → w
export function bestsByExercise(history: Session[]): Map<string, { weight: number; e1rm: number; duration: number; distance: number }>;
export function lastPerformance(history: Session[], exerciseId: string): SetLog[] | null; // done sets from most recent session containing it
export function summarizeSession(s: Session, history: Session[], now: number): SessionSummary;
```
Rules: `toggleSetDone` on the first set ever done also sets `firstSetAt` if unset. Volume = Σ weightKg×reps over done sets with both non-null. Sets with null values never produce NaN. PRs compare against `bestsByExercise(history)`; an exercise with no history yields no PR (first time isn't a "record"). `setupAndPauseMs = (finishedAt − openedAt) − trainingMs`.

- [ ] **Step 1: Write failing tests:**
  - `trainingMs` is 0 before `startFirstSet`; with openedAt 0, firstSetAt 60_000, pause 600_000→660_000, now 1_260_000 → `1_140_000`.
  - Restart safety: `trainingMs(JSON.parse(JSON.stringify(s)), now)` equals `trainingMs(s, now)` (Review Focus 2).
  - `pause` while paused and `resume` while running are no-ops.
  - `addSet` copies weight/reps of the previous set with `done: false`.
  - `summarizeSession` volume: sets (60kg×10 done), (60kg×null done), (null×8 done), (80kg×5 not done) → `volumeKg === 600`, `setsDone === 3`, no NaN anywhere (Review Focus 1).
  - PR: history best bench 80×5; session bench 85×3 → PR `{kind:'weight', value:85}`; first-ever exercise → no PR.
  - Cardio: done set `durationSec 1200, distanceKm 5` vs history best 4 km → PR `distance 5`; contributes 0 to volume.
  - `e1rm(100, 10)` ≈ 133.33; `e1rm(100, 1) === 100`.
  - `lastPerformance` returns sets from newest session only.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat(domain): session engine`.

### Task 7: Rest timer, haptics, keep-awake services

**Files:**
- Create: `src/services/restTimer.ts`, `src/services/haptics.ts`, `__tests__/services/restTimer.test.ts`

**Interfaces — Produces:**
- `DEFAULT_REST_SEC = 90` (Plan 2 will vary by build).
- `restRemainingMs(endsAt: number, now: number): number` (never negative).
- `startRest(seconds: number, now: number, deps?): Promise<{ endsAt: number; notificationId: string | null }>` — schedules one local notification "Rest's up — next set 💪" at `endsAt` (Android channel `rest-timer`, high importance, vibration pattern); returns `null` id if permission denied (timer still works in-app).
- `cancelRest(notificationId: string | null, deps?): Promise<void>`.
- `buzz(kind: 'setDone' | 'restOver' | 'pr')` — expo-haptics impact/notification patterns.
- `deps` = `{ schedule, cancel }` injectable for tests; default to expo-notifications.

- [ ] **Step 1: Write failing tests** (Review Focus 5): `startRest(90, 1000, fakeDeps)` calls `schedule` once with trigger at 91_000 and returns `endsAt 91_000`; starting a second rest after cancelling the first results in exactly one outstanding scheduled id; `cancelRest(null)` doesn't call `cancel`; `restRemainingMs(91_000, 100_000) === 0`.
- [ ] **Step 2:** FAIL. **Step 3:** `npx expo install expo-notifications expo-haptics expo-keep-awake`; implement; configure the notification handler so a rest notification arriving while the app is foregrounded is not shown (in-app UI handles it). **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(services): rest timer notifications and haptics`.

### Task 8: Screens — onboarding, home, gyms, workout, history, profile

UI task; follow `anthropic-skills:frontend-ui-engineering`. Screens contain no business logic — they call store actions and domain functions.

**Files:** all `app/**` routes listed in File structure; `__tests__/screens/*.test.tsx`.

**Interfaces:** Consumes everything from Tasks 2–7.

Screen behaviour (copy is the spec's tone — friendly, uses the name):
- **Onboarding** (`app/_layout.tsx` redirects here while `profile === null`): welcome + disclaimer → name, date of birth (blocked with a kind message if `!isAdult`) → sex, height, weight (unit-aware `NumberField`s), experience, injuries (chips, "None" option), "measure body?" toggle → BMI card labelled "a rough starting hint — it can't tell muscle from fat" → build list (`BUILDS`) with "Suggested for you" badge on `suggestBuild(...)`, any selectable → `completeOnboarding`.
- **Home:** greeting by time of day + name ("Evening, Jordan"); Start workout (or Resume if `active`); last workout card (date, duration, volume); placeholder card slots for Plan 2 (today's plan) and Plan 4 (fact of the day) are **not** rendered yet.
- **Gyms:** list incl. Home; add/edit name; equipment checklist grouped (Free weights / Machines / Cardio) with "Full gym" toggle-all; each item has an ⓘ showing `EQUIPMENT[id].howTo` (illustration slot uses a neutral placeholder until Plan 4).
- **Workout setup** (`workout/setup`): choose gym (last used preselected) → first exercise card + needed equipment → big "Start first set" (dispatches `startFirstSet`; clock starts here, not before). Freestyle: user adds exercises from `availableExercises` via `workout/add-exercise` (search + muscle filter chips + "Create custom exercise").
- **Active workout:** header with training clock (from `trainingMs`, ticking each second), Pause/Resume; exercise cards showing "Last time: …" from `lastPerformance`; set rows (weight × reps for strength/bodyweight; time / distance / level for cardio) with large ✓; ticking ✓ → `buzz('setDone')`, starts rest (`startRest(DEFAULT_REST_SEC)`), shows a rest sheet with countdown, +15 s, Skip (Skip/finish → `cancelRest`); `useKeepAwake()` while active; Finish → confirm → `finishSession` → summary; Discard with confirm.
- **Summary:** "52 min training · 8 min setup & pauses", volume, sets, PR list with `buzz('pr')` and a celebratory animation.
- **History:** sessions newest first (date, gym, duration, volume); tap to expand exercises/sets; delete with confirm; `EmptyState` when none.
- **Profile:** edit profile fields and build; units and theme; Gyms link; Backup section (Task 9).

- [ ] **Step 1: Write failing screen tests:**
  - Onboarding: DOB under 18 shows the under-18 message and the Next button is disabled.
  - Onboarding build step marks exactly one build "Suggested for you".
  - Setup screen: before tapping "Start first set", store `active.firstSetAt` is undefined; after, it's set.
  - Active workout: tapping ✓ on a set marks it done and shows the rest sheet.
  - History: `EmptyState` when there are no sessions; one card per session otherwise.
- [ ] **Step 2:** FAIL. **Step 3:** Implement screens. **Step 4:** PASS; typecheck clean.
- [ ] **Step 5:** Visual review: web export + Playwright screenshots (412×915, dark and light) of every screen with seeded demo data; fix anything off-system (hard-coded colours, cramped spacing, misaligned numbers). Send the screenshots to the owner.
- [ ] **Step 6:** Commit `feat(app): onboarding, gyms, workout logging, history, profile`.

### Task 9: Backup export / import

**Files:**
- Create: `src/domain/backup.ts`, `__tests__/domain/backup.test.ts`
- Modify: `app/(tabs)/profile.tsx` (Backup section)

**Interfaces — Produces:**
- `BACKUP_KIND = 'gym-buddy-backup'`
- `serializeBackup(d: AppData, now: Date): string` → JSON `{ kind, version: 1, exportedAt, data }`.
- `parseBackup(text: string): { ok: true; data: AppData } | { ok: false; reason: 'not_json' | 'not_gym_buddy' | 'newer_version' | 'invalid' }` — validates shape of every field (types, arrays) before returning `ok`.
- `backupFileName(now: Date): string` → `gymbuddy-backup-YYYY-MM-DD.json`.
- UI: "Export backup" writes the file with expo-file-system and opens `expo-sharing`; "Import backup" uses `expo-document-picker`, shows a confirm ("This replaces everything on this phone"), then `replaceAll`. Failure reasons map to plain messages ("That file isn't a Gym Buddy backup", "This backup is from a newer version — update the app first", …).

- [ ] **Step 1: Write failing tests** (Review Focus 3): round-trip `parseBackup(serializeBackup(d))` deep-equals `d` for a populated fixture (profile, 2 gyms, 3 sessions, active session, custom exercise); `'{'` → `not_json`; `'{"hello":1}'` → `not_gym_buddy`; version 2 → `newer_version`; `sessions: "x"` → `invalid`; `backupFileName(new Date('2026-11-25'))` → `gymbuddy-backup-2026-11-25.json`. Store test: failed import leaves state unchanged.
- [ ] **Step 2:** FAIL. **Step 3:** `npx expo install expo-file-system expo-sharing expo-document-picker`; implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: backup export and import`.

### Task 10: Signed release APK

**Files:**
- Create: `docs/release-key.md`, `credentials/` (git-ignored), `scripts/build-apk.sh`
- Modify: `app.json` (app icon & splash using the orange dumbbell; version 1.0.0, `android.versionCode` 1)

- [ ] **Step 1:** Generate the release keystore: `keytool -genkeypair -v -keystore credentials/gym-buddy-release.keystore -alias gym-buddy -keyalg RSA -keysize 2048 -validity 10000` with a generated strong password stored in `credentials/keystore.properties` (git-ignored). Never commit either file.
- [ ] **Step 2:** `scripts/build-apk.sh`: prebuild, inject signing config from `credentials/keystore.properties` via an Expo config plugin (`plugins/withReleaseSigning.js`), `assembleRelease`, copy to `dist/gym-buddy-1.0.0.apk`.
- [ ] **Step 3:** Run it. Verify: `/opt/android-sdk/build-tools/35.0.0/apksigner verify --print-certs dist/gym-buddy-1.0.0.apk` prints the `gym-buddy` certificate; `aapt2 dump badging` shows package `com.gymbuddy.app`, `allowBackup` true.
- [ ] **Step 4:** Write `docs/release-key.md`: what the key is, why losing it blocks updates forever, exact steps to back up the keystore + password to two places (e.g. password manager + offline USB), and how Play App Signing relates later.
- [ ] **Step 5:** Run full suite: `npm test && npm run typecheck && npm run lint` → all pass. Commit `build: signed release APK`. Send the APK and the key-backup doc to the owner; send the keystore file to the owner separately and remind them to back it up.
