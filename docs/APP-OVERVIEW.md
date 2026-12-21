# Gym Buddy — app overview

Free Android gym app (v1.8.0). No ads, no paywalls, no account, no server — all data stays on the phone. Also builds as an installable web app for iPhone (Add to Home Screen, works offline).

## What it does
- **Onboarding (18+):** name, body stats, experience, injuries, your work week → suggests a build (Cut, Lean & toned, Build muscle, Get stronger, General fitness).
- **Your week:** office/home/off days → suggests gym days (e.g. office days = rest). Optional gym-day reminders.
- **Routine:** weekly plan built from build, experience, injuries and gym equipment (full body / upper-lower / push-pull-legs). Editable. Rebuilds when goal/experience changes.
- **Gyms:** multiple gyms with equipment checklists (with "what is this?" notes). GPS suggests which saved gym you're at.
- **Workouts:** pick Easy / Medium / Hard / Build-up (starts easy, ramps up, reveals how far you went). Sets prefilled with targets; rest timer vibrates with screen off; "Machine taken" (swap / do later / wait), "I've still got more", "I'm done". Freestyle workouts too.
- **Warm-ups:** guided 5–8 min warm-up for the day's muscles, ramp-up warm-up sets on the first lift (not logged), and **easing back in** — two lighter weeks after 14+ days off or when you say you haven't trained in a while.
- **Widget & gym-floor tools:** Android home screen widget (protein/calories left, today's workout), plate calculator, per-exercise rest times and alert style.
- **Progression:** hit all reps → weight goes up next time; miss twice → drops 10%; "Too heavy" button.
- **How-to guides:** every exercise has setup, form tips, common mistakes, "stop if" warning.
- **Progress tab:** history of every workout (moved here from its own tab), weight chart, measurements, US Navy body-fat estimate, progress photos (Android), strength (est. 1RM) charts, weekly streak.
- **Weekly check-in:** weight, how training felt (too easy / right / too hard adjusts targets), energy & sleep.
- **Facts:** 494 training/nutrition/gym facts — fact of the day on Home, one per exercise during rests, no repeats.
- **Food:** protein-first daily target (from weight × goal) and calorie estimate, both editable. Log by search (366 built-in foods incl. SA staples), quick add, barcode scan (Open Food Facts; not found → add it once, saved to that barcode) and your own foods. Home shows protein today.
- **Recipes:** recipe box with a builder (ingredients by search + grams, steps, portions → protein/kcal per portion, "Ate a portion", "Open video"). Import from a TikTok link: reads the caption, pulls out amounts, you review the matches. Only caption + link stored.
- **Body check:** tape-measure body fat (US Navy), muscle (FFMI) and waist-to-height instead of BMI; suggests a build (never switches it for you).
- **Goals:** a measurable target per build (body fat for Cut/Lean, FFMI for muscle, lifts × bodyweight for strength, consistent weeks + waist for general), progress %, staged cuts, 25/50/75/100 % milestones, then **Stay fit** mode. Three weekly challenges picked by the app, ticked off automatically. Share cards for wins (weight/body fat hidden unless switched on).
- **Calories burned:** estimated from workouts, or real steps/active calories via Health Connect (optional). Calorie target = base + burned. Protein and calorie rings on Home.
- **Backup:** export/restore a file; Android auto-backup.
- **You:** body stats, links to body check, goal, week, routine, gyms and Settings; name, build, experience, injuries.
- **Settings:** rest alerts, check-in, food targets, units (kg/lb), theme, Health Connect, speech model, backup, privacy policy, Ko-fi support link (ko-fi.com/awlabs), updates.
- **Look (1.9.0):** graphite with one orange accent; a quiet four-tab bar (Home, Food, Progress, You) that hides on scroll.

## Tech
React Native + Expo SDK 58, TypeScript, Expo Router, Zustand (persisted on-device). ~310 Jest tests. Signed APK via Gradle; `npm run aab` for Play Store, `npm run web:build` for the iPhone web app.

## Not done yet / planned
- Exercise pictures (parked — current look rejected; tools in `tools/art/`).
- Food: Android share-sheet import, photo food scan (later).
- Public download page + hosted privacy policy (waiting on a GitHub org), Play Store release (12 testers × 14 days first), more facts (~1,000 goal).
