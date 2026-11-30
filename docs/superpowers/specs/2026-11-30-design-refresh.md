# Gym Buddy — Design refresh ("less AI written all over it")

Date: 2026-11-30 · Owner: "Do the design please", following the frontend-ui-engineering skill.

## References and assumptions
No visual reference catalogue is reachable from the build environment, so the direction is based on how established strength-training log apps and phone fitness apps structure their screens (not their branding): dense lists and set tables instead of stacked cards; big condensed numbers; one accent colour; short plain labels. Nothing is copied — the result uses Gym Buddy's own orange, dumbbell mark and content.

## What makes the current UI look AI-made (to remove)
- Every block is the same rounded (22 px), bordered card in a vertical stack — no hierarchy.
- Small all-caps tracked labels everywhere (DUE, MONTHLY REMINDER, ADD FOOD, QUICK ADD PROTEIN (G)).
- Two accent colours (orange + cyan) used decoratively.
- Generous equal padding everywhere.
- Chirpy assistant copy, emoji in UI text (💪 🎉 ✅ ⬜ 🎬), em-dash asides.
- Default-looking type pairing.

## Design contract (applies to every screen)
- **Type:** Barlow Condensed (600/700) for titles and numbers — gym-signage feel, compact; Barlow (400/600) for body. Labels are sentence case, not uppercase.
- **Colour:** warm near-black background, one accent (brand orange) for the primary action and progress only; success green only for "done". Cyan removed. Semantic tokens only.
- **Shape:** radius hierarchy — controls 6, containers 10, chips pill. No borders on everything: containers are filled surfaces; hairline dividers separate rows.
- **Layout:** one clear primary block per screen; secondary information as grouped list rows (title, detail, chevron) inside one container; spacing scale 4/8/12/16/24.
- **Copy:** short, direct, no emoji, no exclamation-y coaching lines, no em-dash asides; numbers first ("2 of 3 workouts this week").

## Screen contracts
- **Home** — job: what to do today. Primary action: Start workout. Shows: today's workout + week count (top block), protein/calorie rings, goal progress, a compact "To do" list (check-in, backup) and the fact.
- **Food** — job: log what you ate. Primary action: search to add. Shows: today's totals (rings), search, today's list; quick add and recipes/scan as secondary rows.
- **Workout / Progress / Profile / Goal** — same tokens and list rows; copy pass.

## Not changing
Navigation, features, data. Accessibility labels keep working (tests use them).
