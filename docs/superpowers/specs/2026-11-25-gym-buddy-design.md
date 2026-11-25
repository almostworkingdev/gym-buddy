# Gym Buddy — Design

Date: 2026-11-25
Status: Approved by owner (2026-11-25)

Items marked **(builder's call)** or **(Claude's call)** were proposed by Claude, not
decided by the owner; everything else was said or explicitly agreed by the owner.

---

## 1. Intent and why

The owner is getting back into the gym and wants to "start gyming properly". In the
past they used gym apps that (a) named machines they couldn't recognise and (b) put
features behind paywalls ("I'm already paying for a membership"). They want a free
app that **trains with you**: it logs every set, shows real progress over time, and
tells a beginner what to do — sized to their body, goal, schedule, and the gym they're
actually standing in.

It's for the owner first, then anyone: shared as a free download on GitHub / the
owner's website now, and on the Google Play Store later once they've saved for the
US$25 developer fee.

**Success looks like:** the owner opens it after work on a gym day, it knows which gym
they're at, hands them a ~60-minute session they understand (pictures of every
machine), logs it with almost no typing, and after a month they can *see* they've
changed — weight, measurements, lifts — and feel good about it.

## 2. Goals

1. Log sets (weight × reps) fast, during a real gym session.
2. Show progress: body weight change, optional measurements, estimated body fat,
   strength (best lifts, PRs, total volume), consistency.
3. Recommend a build and generate workouts from the user's profile, build, experience,
   injuries, the equipment at their current gym, and the chosen intensity.
4. Plan the week: gym days vs rest days, suggested from the user's work schedule.
5. Teach: an illustration + how-to for every machine and exercise; a large library of
   training/legend facts with no repeats.
6. Free forever on Android; a free web version for iPhone users.

## 3. Non-goals for v1 / planned later

Planned, in this order, each as its own project with its own design:
1. **Food tracker** — on-device, no server; Open Food Facts (free) + manual entry;
   calorie/protein targets from profile + build.
2. **Share card** — the app renders a progress image on-device (streak, PRs, workouts…;
   body weight/photos off by default; app-owned artwork only, no gym logos or photos
   of real people); the user shares it themselves via the system share sheet.
3. **Smartwatch** — maybe.

Not planned (owner decided against): friends, leaderboards, accounts, cloud sync,
any server. Also out: discovering unknown gyms (paid Google Places), native iPhone
app (Apple's US$99/year).

## 4. Anti-goals (failure even if it "works")

- **Any paywall, ad, subscription, or required account.** Everything is free.
- Exercises named without a picture/explanation a beginner can follow.
- Suggesting exercises the user's gym can't support, or that aggravate a declared injury.
- Storing user body data on a server the owner is responsible for (owner explicitly
  does not want legal exposure, e.g. POPIA).
- Losing a user's training history when they change phones (mitigated by backup).
- Facts repeating noticeably, or every device showing the same fact on the same day.

## 5. Constraints

- **Cost:** zero ongoing cost to the owner. No paid APIs, no servers.
- **Platforms:** Android app (primary, full features). iPhone via an installable web
  app (Add to Home Screen), built from the same codebase.
- **Offline:** everything works offline once installed/loaded.
- **Privacy:** all data stays on the device. Location is only read in the foreground
  when starting a workout.
- **Locale defaults (Claude's call):** metric (kg, cm); owner is in Cape Town. Imperial
  (lb, in) selectable in settings.
- **Signing:** the Android release signing key must be created once and backed up by
  the owner; every future update (including Play Store) must use the same key. The
  owner must receive explicit step-by-step backup instructions.
- **Images:** no copyrighted photos of branded machines or of real people. Machine
  and exercise images are original illustrations bundled in the app.

## 6. Approaches considered

| Approach | Trade-offs | Outcome |
|---|---|---|
| **Native Android (Kotlin + Compose)** | Most reliable reminders/timers/GPS; Android only; iPhone means a rewrite. | Rejected — owner wants iPhone users too. (A partial Kotlin scaffold exists at `/home/user/GymBuddy`; it is abandoned.) |
| **Flutter** | Android + iOS, great custom visuals; Dart only used here; iOS builds need a Mac or Codemagic. | Not chosen. |
| **React Native + Expo** | Android + iOS + web from one TypeScript codebase; cloud iOS builds without a Mac; TS overlaps with owner's website work; custom charts take some care. | **Chosen.** |
| **Web app only** | Free everywhere; browser storage can be wiped; weak reminders/timers on iPhone. | Rejected as the *only* target; used as the iPhone delivery route. |

**Decision:** React Native + Expo (TypeScript). Ship the **Android app first**, fully
featured. Then, as a separate later phase, a **web build** for iPhone users. If the
owner ever pays for Apple's program, the same code can become a native iPhone app.

**Data portability decision (Option A):** no sync. A **Backup** section in the user's
Profile exports/imports a single file. Android additionally uses the OS's built-in
Auto Backup to the user's Google account (free, automatic restore on new phones).

### Web version (iPhone) known limitations — accepted by owner
- No gym-day reminders (would need a push server).
- No vibration at rest-timer end → sound + on-screen alert instead.
- Rest timer can't alert while the screen is locked; shows correct time on return.
- GPS gym detection works (only used while the app is open).
- Monthly "back up your data?" prompt on the web version.

---

## 7. The design

### 7.1 Onboarding / Profile

Collected at setup, editable later in **Profile**:

- **Age gate: 18+.** Checked at setup (owner allowed 16+ or 18+; Claude chose 18+ —
  adult training guidance applies cleanly and no teen-audience Play policies).
- **Name** — the app addresses the user by name ("Evening, Jordan. Legs today?").
- **Required:** weight, height, age, sex, experience level, injuries / no-go areas.
  (Owner asked for weight + height as the core; Claude proposed age, sex, experience,
  injuries as also needed for safe, correct workouts — owner did not object.)
- **Optional:** tape measurements (arms, chest, waist, thighs, neck, hips) — only if
  the user turns "measuring" on; progress photos (on-device only).
- Shows BMI, clearly labelled as a rough starting hint (it can't tell muscle from fat).
- A short, plain disclaimer: not medical advice; see a doctor if you have conditions.

**Build selection.** After details, the user picks a build from a simple list. Each
has a one-line plain explanation; one is marked **"Suggested for you"** based on BMI
(+ experience). The user may pick any and change it later:

| Build | Plain description | Training character (Claude's call) |
|---|---|---|
| Lose fat (Cut) | Drop body fat | More sessions/week, moderate load, higher reps, shorter rest |
| Lean & toned | Defined, athletic look | Mixed weights + conditioning |
| Build muscle | Get bigger | Moderate load, 8–12 reps, volume focus |
| Get stronger | Lift heavier | Heavy load, 3–6 reps, longer rest |
| General fitness | Feel fitter overall | Balanced, beginner-friendly |

Beginners on any build get simpler exercises and fewer sets in the first weeks.

### 7.2 Gyms and equipment

- Users add any number of gyms, e.g. "Zone Fitness Blue Route", "Zone Fitness Wynberg
  Mall". Plus a built-in **Home / no equipment** option.
- Each gym has an **equipment checklist** of equipment *types* (barbell + rack,
  dumbbells, cable machine, Smith machine, leg press, lat pulldown, pull-up bar,
  benches, kettlebells, cardio machines, etc. — final list is the builder's call).
  A **"Full gym"** button ticks everything.
- **Every equipment item has an illustration** and a 2–3 line "how to use" note.
- **Location:** when adding a gym the user taps **"I'm here now"** to save its
  coordinates. When starting a workout, the app reads location once (foreground only);
  if within ~200 m of a saved gym it suggests it ("Looks like you're at …"). The user
  can always pick a different saved gym from the list underneath. If location is
  denied, the user just picks from the list.

### 7.3 Schedule

- For each weekday the user sets **type** (Office / Home / Day off), **work start and
  end times**, and optional **commute time** on office days.
- The user also says when they prefer to train (before work / lunch / after work /
  any). Owner's case: after work; office days (Mon, Wed) are rest days.
- The app **suggests gym days** if the user hasn't chosen them: number of days/week
  comes from build + experience (builder's call on exact numbers), spaced so no two
  hard days are back-to-back, respecting rest-day preferences (e.g. office days).
- Users can move any session to another day.
- **Reminders (Android only):** optional, off by default; a notification on gym days
  at a user-chosen time ("Gym today — after 5?").

### 7.4 Workout generation

Inputs: profile, build, experience, injuries, current gym's equipment, intensity,
target duration, recent history.

- **Default session length ~60 min of training time.** Number of exercises/sets is
  calculated to fill it, rest included.
- Exercises are filtered by available equipment and declared injuries; substitutes
  target the same muscles.
- **Intensity, chosen when starting a session (4 options):**
  - **Easy** — fewer sets, lighter targets.
  - **Medium**
  - **Hard** — more volume, heavier targets.
  - **Build-up** — a **visible fourth option the user chooses knowingly** (owner
    decision), described as "starts easy, gets a bit harder as you go". First sets are
    genuinely light; each subsequent set steps up so the session ends at
    medium-to-hard effort — further than the user expects. The end summary reveals
    how far they went ("You started on 'easy' and finished at hard effort"). This
    "you did more than you thought" moment is a core feature. The app never silently
    converts an Easy day into Build-up.
- **Progression across weeks:** when the user hits all target reps, the next target
  goes up a little (e.g. +2.5 kg or +1 rep; builder's call on rules per build). If a
  target is too much, the user lowers it in one tap and the app learns from that.

### 7.4a Routine, custom workouts and cardio

- **Fixed weekly routine (owner decision):** the app generates a weekly routine
  (e.g. a split across the planned gym days) that **repeats week to week**, so lifts
  are trackable. The user can **view and edit it**: swap exercises, reorder, add/remove.
  Generation adapts intensity/targets per session; the exercise list stays stable
  unless the user or a gym's equipment forces a swap.
- **Freestyle workouts (owner decision):** a user can start a blank workout and pick
  exercises themselves from the library — for people who don't want an app-led plan.
- **Custom exercises:** users may add exercises not in the library; these show a
  generic placeholder illustration (Claude's call).
- **Cardio (Claude's call):** cardio is logged as time + optional distance + optional
  level. "Cut" and "Lean & toned" sessions end with a 10–15 min cardio finisher; Home
  sessions can include bodyweight conditioning circuits. Cardio counts toward session
  time but not toward kg volume or strength PRs (cardio has its own bests: longest,
  furthest).

### 7.5 During a workout

- **Setup screen first:** opening a workout does not start the clock. The user sees the
  first exercise, its illustration and the equipment needed. The clock starts on
  **"Start first set"**.
- **Pause** button. Session time counts training time; summary shows both ("52 min
  training · 8 min setup & pauses").
- **Logging:** each set shows target weight × reps, prefilled; tapping ✓ marks it done
  (editing values is optional). Previous performance for the exercise is shown.
- **Rest timer** starts automatically after a set; duration depends on build. On
  Android it vibrates (and sounds) at the end, including with screen off; web uses
  sound + on-screen alert.
- **"Machine taken"** button with three choices:
  1. **Swap** — do an alternative for the same muscles with available equipment.
  2. **Do something else first** — jump to a later exercise, return to this one.
  3. **Wait** — pause the clock and rest until the machine is free.
- **"I've still got more"** — adds another exercise or extra sets.
- **"I'm done"** — ends early, saves what was done; repeated early finishes inform
  future session sizing.
- **End summary:** duration, total volume (kg), PRs hit, Build-up reveal if applicable.

### 7.6 Progress and stats

- **Body weight** chart with weekly/monthly change ("−2.1 kg this month").
- **Measurements** charts (only if measuring is on).
- **Estimated body fat** via the US Navy formula (waist + neck; + hips for women),
  only when the needed measurements exist. Lets the user tell muscle gain from fat gain.
- **Progress photos** (optional, on-device only), side-by-side before/after.
- **Strength:** best lift per exercise, PR alerts, total volume, estimated 1RM trends.
- **Consistency:** streak of weeks hitting the planned gym-day target.

### 7.7 Check-ins

- **Weekly by default, fortnightly optional; always skippable.**
- Asks: current weight; how workouts felt (too easy / about right / too hard);
  energy and sleep (1–5); measurements only if measuring is on.
- The app uses answers to adjust next week (harder / easier / same).

### 7.8 Facts

- Built-in library of **~1,000 short facts**: training science, nutrition-for-training
  basics, history, and gym legends (Arnold Schwarzenegger, Ronnie Coleman, Franco
  Columbu, Lee Haney, etc.). Text only, no photos of people. Facts about real people
  must be accurate; quality over quantity.
- **Shown:** one on the home screen per day; one during rest timers (roughly once per
  exercise, not every rest — Claude's call, to make the library last ~a year).
- **Context-matched:** e.g. leg facts on leg day during rests; general/legend facts
  on home.
- **No repeats until all relevant facts have been seen.** Each device shuffles with
  its own random seed so different users don't see the same fact on the same day.
  Seen-state is included in backups.

### 7.9 Backup (Profile → Backup)

- **Export backup** → one file (all data, including fact seen-state; photos
  optional/large — builder's call on whether to include them) shared via the system
  share sheet (Drive, iCloud Drive, WhatsApp, AirDrop…).
- **Import backup** → restores everything on a new device.
- Android: OS Auto Backup enabled so a Google-account restore brings data back.
- Web: monthly "back up your data?" prompt.

### 7.9a Support button

- Optional **"Support Gym Buddy"** button in Profile opening the owner's external
  donation page (owner sets the page up). **Never unlocks anything.**
- Present in the GitHub/website build only. For the Play Store build, decide at
  publish time: Google Play Billing tip, or remove (check current Play Payments
  policy then).

### 7.10 Look and feel (Claude's calls)

- Dark theme default (gym lighting, battery); light theme available.
- Large touch targets and minimal typing — usable mid-set with sweaty hands.
- Friendly, encouraging tone using the user's name.
- Owner asked for it to be **beautiful**: a polished, cohesive visual design is a
  requirement, not polish-if-time-allows.

### 7.11 Distribution

- Phase 1: signed Android APK published via **GitHub Releases**, linked from the
  owner's website (hosted on GitHub, still being built).
- Built Play-Store-ready from day one: privacy policy page (location use, all data
  on-device), store-ready icon, release signing key with owner backup instructions.
- Phase 2: web build for iPhone users, hosted on the owner's GitHub site.

---

## 8. Left to the builder

- Data storage engine (must work on Android and web, and be covered by Android Auto
  Backup).
- Exact workout-programming rules: sets/reps/rest per build × intensity × experience,
  days per week, progression increments, session-size calculation, the Build-up ramp
  curve. Should follow mainstream, beginner-safe strength-training practice.
- Final exercise and equipment lists, injury → excluded-exercise mapping, substitution
  map.
- Illustration style and production (original vector art, consistent set).
- Chart library, navigation structure, screen layouts.
- Backup file format and versioning.
- Writing and fact-checking the ~1,000 facts.
- Test strategy.
