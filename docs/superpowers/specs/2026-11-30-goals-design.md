# Gym Buddy — Body check, goal tracker and calories burned (1.6.0)

Date: 2026-11-30 · Status: Approved by owner (2026-11-30), including "base + burned" calorie target.
Items marked *(Claude's call)* were proposed by Claude, not decided by the owner.

## 1. Intent and why
Suggested by the owner's colleague and girlfriend:
- **Calories:** "it's worth actually knowing how much you burnt" — and a calorie ring on the Home screen.
- **Goal tracker:** "see your progress towards your build, and have mini challenges to achieve, set by the app", shareable with a share card. Plus an **infinite goal** once the real goal is reached, "cause you don't actually stop gyming once you reach your goal, you still need to stay fit."
- **Better than BMI:** "someone as skinny as me can have a good BMI, but a built unit can have the same BMI and be in shape." The app currently suggests a build from BMI (`suggestBuild` in `src/domain/body.ts`), so it needs a more accurate way to read someone's build.

After this, the owner wants to revisit the app's look ("less AI written all over it") — separate project.

## 2. Goals
1. Judge body build from **body fat % and muscle**, not BMI.
2. A **goal per build** with a real, measurable target and a progress bar.
3. **Weekly mini challenges** set by the app, completed automatically from logged data.
4. A **share card** for milestones and challenges (image made on the phone, shared via the system share sheet).
5. **Stay fit** mode after the goal is reached — never "done".
6. **Calories burned** (workouts estimated; optional Health Connect for real phone/watch data) and a **calorie ring on Home**.

## 3. Non-goals
Leaderboards, friends, accounts, servers (owner ruled these out at the start); smart-scale/Bluetooth body-fat devices; photo-based body-fat guessing; iPhone Health (web app can't).

## 4. Anti-goals
Pretending estimates are exact (always label body fat, FFMI and calories as estimates); shaming language about bodies; sending health data anywhere; share cards that show body weight or photos unless the user turns that on.

## 5. Approaches
**Calories burned** (owner picked **Both**):
| | Trade-off | Outcome |
|---|---|---|
| Estimate from logged workouts | No permission; misses walking/daily movement | Always on |
| Health Connect (Android) | Real steps/active calories from phone or watch; one permission, Android 8+ | Optional, off until turned on |
| Health Connect only | Nothing without a phone/watch that tracks | Rejected |

**Body build** *(Claude's call, owner agreed to "go for it")*:
| | Trade-off | Outcome |
|---|---|---|
| Tape-measure body fat (US Navy) + FFMI | Needs a tape measure; ±3–4% vs lab | **Chosen** (formula already in the app) |
| BMI | Can't tell muscle from fat | Fallback only when no measurements, labelled "rough" |
| Photo AI | Inaccurate, needs a model/server | Rejected |

**Share card image** *(Claude's call)*: draw the card as a normal React Native view, capture it with `react-native-view-shot` (community, widely used, on-device), share with `expo-sharing.shareAsync`. Alternative (SVG → PNG by hand) is more work for the same result.

## 6. Design
### 6.1 Body check (replaces BMI for build suggestions)
- **Inputs:** height, weight, sex (already stored); tape measurements waist + neck (+ hips for women), already supported in body logs.
- **Body fat %:** existing `navyBodyFat`. **FFMI** = lean kg ÷ height m², normalised: `+ 6.1 × (1.8 − height m)`. **Waist-to-height** ratio.
- **Where asked:** onboarding gets an optional "Body check" step (with how-to-measure tips); Profile → "Body check" any time; weekly check-in already offers measurements.
- **Bands *(Claude's call)*:** body fat — men: lean < 15, average 15–22, high > 22; women: < 23, 23–30, > 30. FFMI — men: low < 19, trained 19–22, high > 22; women: < 15, 15–18, > 18.
- **Suggested build:** high fat → Cut · average fat + low FFMI → Build muscle · low fat + low FFMI ("skinny") → Build muscle · average fat + trained FFMI → Lean & toned · low fat + trained/high FFMI → Get stronger. No measurements → current BMI rule, labelled "rough — add a waist and neck measurement for a better read".
- **Measuring off:** doing a body check (onboarding step or Profile) is an explicit choice, so it turns measurements on. Users who never do one keep the BMI "rough" read and see a gentle "Add a measurement" on body-fat goals; measurement challenges are only picked for users with measuring on *(Claude's call)*.
- **Suggest, never switch:** a new body check that points to a different build only shows a suggestion ("Your numbers now fit Lean & toned — switch?"); the build (and goal) only changes when the user says so *(Claude's call)*.
- Profile shows a "Your build" card: body fat %, FFMI, waist/height, each with a plain-words band ("athletic", "average", …) and "estimate".

### 6.2 Goal per build
Set when the build is chosen; editable; restarts when the build changes. Start value recorded at that moment.
| Build | Target *(Claude's call, editable)* |
|---|---|
| Cut | Body fat: men 15 %, women 23 % (or start − 5, whichever is higher) |
| Lean & toned | Body fat: men 12 %, women 20 % |
| Build muscle | FFMI + 2 from start (capped men 23, women 19.5), body fat kept under men 20 / women 28 |
| Get stronger | Bench / squat / deadlift at ×bodyweight: men 1.0 / 1.25 / 1.5, women 0.6 / 0.9 / 1.1 (est. 1RM from logged sets) |
| General fitness | 12 weeks with 3+ workouts and waist-to-height under 0.5 |
- Progress % = how far from start to target (0–100), shown as a bar on Home and a Goal screen with history.
- **Goals with several parts** (Get stronger's three lifts, General fitness's weeks + waist ratio): progress = the **average** of each part's progress, each capped at 100 %. Build muscle's body-fat ceiling is a **guard**, not part of the %: going over it shows a warning and a "lean out first" suggestion *(Claude's call)*.
- **Staged cuts:** if the first Cut target is "start − 5" (above the healthy target), reaching it starts the next Cut stage (another −5, never below the healthy target). Stay fit only begins at the healthy target *(Claude's call)*.
- Without measurements, body-fat goals show "Add a measurement to track this".

### 6.3 Weekly challenges
- Each Monday the app picks **3 challenges** for the week from a pool, matched to the build and what the user logs *(Claude's call)*. Examples: hit protein 5 of 7 days · 3 workouts · beat a lift (any est. 1RM PR) · log a waist + neck measurement · stay within ±10 % of calories 5 days · 7,000+ steps 4 days (only with Health Connect).
- Completed automatically from logged data; a small celebration and a "Share" button.
- History of completed challenges (badge count) on the Goal screen.

### 6.4 Milestones and share card
- Milestones at 25 / 50 / 75 / 100 % of the goal, plus each completed challenge.
- **Share card:** app artwork (orange/dark brand, dumbbell mark), headline ("Halfway to my cut"), 2–3 stats (streak, workouts, challenge), "Gym Buddy". Body weight, body fat and photos **off by default**, toggles on the share screen. No gym logos or real people's photos (original spec).

### 6.5 Stay fit (infinite goal)
- At 100 %: celebration + share card, then the goal becomes **Stay fit**: keep each reached part within a band (e.g. body fat ± 2 %, FFMI not dropping > 0.5, lifts within 10 %) and keep training.
- Shows "weeks in range" streak; challenges keep coming; "Set a new goal" any time.

### 6.6 Calories burned + Home ring
- **Workout estimate:** MET × body kg × training hours; MET by intensity *(Claude's call)*: easy 3.5, medium/build-up 5, hard 6; cardio exercises 7.
- **Health Connect (optional):** Profile → "Connect Health Connect" reads today's **active calories burned** and **steps** (read-only). If it has active calories for a day, use them (they already include workouts from a watch); otherwise the workout estimate.
- **Calorie target becomes base + burned *(Claude's call)*:** base = BMR × 1.2 (sedentary), adjusted for build (cut −20 %, muscle +10 %); the day's target adds calories burned. Replaces the current gym-days activity factor so active days earn more food and rest days don't over-count. User overrides still win.
- Challenges that compare to the calorie target use the **end-of-day** target (base + everything burned that day).
- **Home:** two rings — protein and calories ("1,840 eaten · 450 burned · 760 left"). Food tab shows the same numbers.

### 6.7 Privacy
Health Connect data is read on the phone only, never sent or backed up to the export file *(Claude's call: don't store raw HC data; just show today's numbers)*. Body measurements already stay on the phone. Policy updated: Health Connect use, what's read, how to disconnect. Play Store will need the Health Connect declaration later (noted in docs/play-store.md).

## 7. Constraints
Expo SDK 58 CNG (no hand-edited android/), Android-first, works offline, free, no server. Health Connect needs Android 8+ (minSdk 26) via `react-native-health-connect` v4 (Expo plugin built in). Web/iPhone: everything except Health Connect and share-card image (web shows the card; sharing falls back to download).

## 8. Left to the builder
Challenge pool wording and selection rules, exact milestone thresholds per metric, screen layouts, share-card artwork, est.-1RM choice (existing `strengthSeries`), migration of existing users (compute body check from any logged measurements; start goals from today), tests.
