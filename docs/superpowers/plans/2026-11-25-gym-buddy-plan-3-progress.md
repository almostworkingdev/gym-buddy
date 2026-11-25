# Gym Buddy — Plan 3: Progress & Check-ins Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (owner chose Native). Ponytail (full): smallest complete change.

**Goal:** See change over time — body weight, optional tape measurements + Navy body-fat, progress photos, strength trends, weekly streak — and a skippable weekly/fortnightly check-in that nudges next week.

**Architecture:** One new list `bodyLogs` on `AppData` (weight, measurements, photo, check-in answers all optional on one entry). Pure maths in `src/domain/progress.ts`. One tiny SVG line chart (react-native-svg, already installed). New "Progress" tab + `/check-in` route.

**Spec:** §7.6, §7.7. **New dependency:** `expo-image-picker` (bundled version, npm) — only way to take/pick a photo.

## Global Constraints
- Plans 1–2 constraints hold. Storage canonical kg/cm. Photos stay on the phone (copied into the app's document folder); **backup file does not include photos** (say so in the UI).
- Measurements, body fat and photos only appear when `profile.measuringEnabled` (photos: always optional).
- Check-in: weekly by default, fortnightly optional, always skippable.
- Backup `version` stays 1; new fields optional; `withDefaults` adds `bodyLogs: []`, `settings.checkInDays: 7`.

## Rules (builder's calls)
- **Navy body fat (cm):** male `495 / (1.0324 − 0.19077·log10(waist − neck) + 0.15456·log10(height)) − 450`; female `495 / (1.29579 − 0.35004·log10(waist + hips − neck) + 0.22100·log10(height)) − 450`; 1 decimal; null if inputs missing or log of ≤ 0.
- **Weight change:** latest weight minus the latest entry at or before 7 / 30 days ago (null if none).
- **Streak:** consecutive Monday-weeks, counting back from last week, where workouts that `countsTowardWeek` ≥ target (`schedule.gymDays.length || 3`); this week adds 1 if already met.
- **Strength trend:** per session, best e1RM of done strength sets for an exercise (Plan 1 `e1rm`), oldest → newest.
- **Check-in effect:** "Too easy" → every strength target +1 load step (bodyweight +1 rep); "Too hard" → `lowerTarget` on every target; "About right" → nothing. Energy or sleep ≤ 2 → Home suggests an Easy day until the next check-in.
- **Check-in due:** at least one finished workout and (no check-in yet, or last check-in ≥ `checkInDays` ago).

## Review Focus
1. Missing/zero measurements → body fat null, never NaN/Infinity. *Task 1.*
2. One weight entry only → change shows "—", chart doesn't crash (≥ 2 points to draw). *Tasks 1, 3.*
3. Kg↔lb / cm↔in → logs stored canonical, shown converted. *Task 3 screen test.*
4. v1.1.x data and backups load with defaults; a backup with a photo path restores without the photo file → photo hidden, no crash. *Tasks 1, 3.*
5. Check-in skipped → not asked again until next period; no target changes. *Task 2.*

---

### Task 1: Data + progress maths
**Files:** Modify `src/domain/types.ts`, `migrate.ts`, `backup.ts`; Create `src/domain/progress.ts`; Tests `__tests__/domain/progress.test.ts`, extend `migrate`/`backup` tests.

**Produces:**
```ts
export type MeasureKey = 'neck' | 'chest' | 'arm' | 'waist' | 'hips' | 'thigh';
export interface BodyLog {
  id: string; at: number;
  weightKg?: number;
  cm?: Partial<Record<MeasureKey, number>>;
  photo?: string;                       // file uri in the app's document folder
  checkIn?: { feel: 'easy' | 'right' | 'hard'; energy: number; sleep: number } | { skipped: true };
}
// AppData gains bodyLogs: BodyLog[] (newest first); Settings gains checkInDays: 7 | 14
```
`navyBodyFat(sex, heightCm, cm): number | null` · `weightChange(logs, days, now): number | null` · `weightSeries(logs): {at, v}[]` · `measureSeries(logs, key)` · `strengthSeries(sessions, exerciseId): {at, v}[]` · `weekStreak(sessions, target, now): number` · `checkInDue(logs, sessions, checkInDays, now): boolean` · `lowEnergy(logs): boolean`.

- [ ] Failing tests: Navy male (178 cm, waist 90, neck 38) ≈ 20.1; female with hips; missing waist → null; waist ≤ neck → null. `weightChange` with entries 85 (10 days ago), 84 (today) → −1 for 7 days; single entry → null. `weekStreak` 3 full weeks + this week met → 4; a gap week breaks it. `checkInDue`: no workouts → false; workout + no check-in → true; check-in 3 days ago, period 7 → false; skipped check-in counts as done. `strengthSeries` best e1RM per session oldest→newest. v1.1 data/backups load with `bodyLogs: []`, `checkInDays: 7`; backup with body logs round-trips.
- [ ] Implement → PASS → commit `feat(domain): body logs and progress maths`.

### Task 2: Store actions
**Files:** `src/state/store.ts`, store tests.
`addBodyLog(log: Omit<BodyLog,'id'>)` (also sets `profile.weightKg` when weight given) · `submitCheckIn(answers | 'skip', body?: {weightKg?, cm?})` (applies the check-in effect to targets) · `deleteBodyLog(id)` · `setCheckInDays(7|14)`.
- [ ] Failing tests: weight log updates profile weight; "too easy" raises bench 60→62.5 and push-up reps 10→11; "too hard" lowers 60→55; skip stores `{skipped:true}`, changes no targets, `checkInDue` false after.
- [ ] Implement → PASS → commit `feat(state): body logs and check-ins`.

### Task 3: Screens — Progress tab, check-in, photos
UI task (theme tokens only). **Files:** Create `src/ui/components/LineChart.tsx`, `src/features/progress/ProgressScreen.tsx`, `src/features/progress/CheckInScreen.tsx`, `src/services/photos.ts`, routes `src/app/(tabs)/progress.tsx`, `src/app/check-in.tsx`; Modify tabs layout, Home (check-in due card, low-energy hint), Profile (check-in every 7/14), app.json (image-picker plugin with plain permission text).
- **LineChart({ points, unit, color })**: SVG polyline + last value label; < 2 points → "Log one more to see a trend".
- **Progress:** streak tile; weight card (chart, 7-day and 30-day change, "Log weight"); body fat + measurement charts when measuring is on ("Add measurements"); photos (add from camera/library, first vs latest side by side, "Photos stay on this phone — not in backups"; missing file → hidden); strength (exercise chips from history → e1RM chart, best weight, total kg lifted).
- **Check-in:** weight, feel (3 chips), energy & sleep (1–5 chips), measurements if on, Submit / Skip this week.
- [ ] Failing screen tests: single weight log shows "—" change and the one-more hint; logging 180 lb in imperial stores ≈ 81.6 kg; check-in submit "Too easy" raises a target and Home stops showing "Check-in due"; missing photo file renders no image.
- [ ] Implement → PASS; typecheck + lint; web tour screenshots of Progress + Check-in; commit `feat(app): progress tab and weekly check-in`.

### Task 4: Release 1.2.0
- [ ] version 1.2.0 / versionCode 4; tests, tsc, lint green; prebuild (new native dep) + Gradle build with 429 retries; `apksigner` SHA-256 `32:C0:9E:46:…:0D:25:FA`; fresh whole-branch review → fix Important+ → merge `main`, push, send APK.
