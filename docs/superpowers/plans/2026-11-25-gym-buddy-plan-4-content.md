# Gym Buddy — Plan 4: Exercise Guides & Facts

> Executor: superpowers:executing-plans (Native). Ponytail (full). Owner chose guide option **A**, split over sessions.

**Goal:** Every exercise gets a moving figure and a short guide (setup, 3 form tips, common mistakes, "stop if…", muscles); ~1,000 facts shown on Home and during rests, no repeats, per-phone random order.

**Spec:** §2.5, §7.2 (equipment pictures), §7.8 (facts). Owner decisions after the spec: guide option A (no body map); facts written in batches of 100–200 across sessions.

## Design (builder's calls)
- **One figure renderer** (`src/ui/components/Figure.tsx`, react-native-svg): side-view stick figure from a `Pose` (hip position + joint angles) plus simple props (barbell, dumbbell, kettlebell, bench, cable, bar overhead, machine seat, floor). Moving = flips between `start` and `end` pose every 1.2 s; reduced-motion users get the start pose only. Pure `joints(pose)` does the geometry.
- **Guide data** (`src/domain/guides.ts`): `GUIDES: Record<exerciseId, { setup: string; cues: string[3]; mistakes: string[]; stopIf: string; poses: [Pose, Pose]; props: Prop[] }>`. Custom exercises fall back to the 2-line how-to and a neutral standing figure.
- **Where shown:** "Getting set up" card, an "How to do it" sheet from each exercise card in a workout, and the routine screen.
- **Facts** (`src/domain/facts/*.ts`): `{ id, text, tags: ('general'|'legend'|'science'|'nutrition'|Muscle)[] }`. Order: seeded shuffle with a per-device seed stored in settings; `seenFacts` ids persisted (and backed up). Pick = next unseen fact whose tags match the context (exercise muscles during rest, general/legend on Home); when all matching are seen, start a new round. One on Home per day; one per exercise during rest.
- Facts about real people must be accurate; when unsure, leave it out.

## Sessions
1. **4a (this session):** Figure renderer + guides for chest, back, shoulders, arms (~33 exercises). Shown on Getting-set-up + "How to do it" sheet.
2. **4b:** Guides for legs, core, cardio (~29) + equipment pictures in the gym checklist.
3. **4c:** Facts engine + first 200 facts; Home + rest-timer display.
4. **4d–4f:** Facts batches to ~1,000. Release a new APK at the end of each session.

## Review Focus
1. An exercise with no guide (custom) → falls back, no crash. 2. Reduced motion → no flipping. 3. Facts: no repeat before all matching facts seen; two phones differ in order; restore keeps seen list. 4. Every catalog exercise has a guide by end of 4b (test enforces). 5. Figure geometry stays inside its box for every pose (test).

## Update (owner decision): art direction
- Stick figures and hand-coded 3D shapes rejected ("looks cheap").
- Owner wants: muscular "gym bro" / "gym girl" look, 3D, **different character per user sex** (profile.sex), made by us (not ChatGPT).
- Chosen pipeline: **Blender (bpy 4.2 via PyPI, Python 3.11) + MakeHuman MPFB2** (github.com/makehumancommunity/mpfb2, assets **CC0**). Script builds a muscular male + female, poses start/end per exercise, renders PNG/WebP at build time; app bundles the images (no 3D at runtime).
- Next: install bpy, load MPFB2, make both characters, render a barbell-curl test for owner sign-off before doing all exercises.
