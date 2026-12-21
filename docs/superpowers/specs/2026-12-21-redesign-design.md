# Gym Buddy redesign: graphite, one accent, quiet bar

Date: 2026-12-21 · Owner approved the look on the mockup canvas ("Lock it in").
Mockups: https://claude.ai/artifact/6sKGv7J6YapGoHyyyWVuLi. The approved boards are "Graphite, one accent", "Workout · less boxy" and the two "Best way" boards (Home and Food with a quiet bar).

## Why
The owner felt the 1.8 look was off overall. Orange was on almost everything (buttons, chips, Delete, Change, How to), every block sat in a box, and the workout screen was cramped: four text buttons per exercise and −/+ steppers on every set. The owner liked the orange but found it "too much". The aim is a calm, modern look where orange only marks the one thing to do next and progress.

## Goals
- A graphite look: near-black background, white text, very few boxes. Sections are separated by space and thin lines, not cards.
- Orange in only three places: the "mark set done" button, the protein ring, and progress lines (goal bar, rest timer bar). Everything else is white, grey or outlined.
- A white pill "Start workout" / "Log food" button as each screen's main action.
- A quiet bottom bar with 4 icons (Home, Food, Progress, You), no box and no top line. Only the current screen's icon is white and shows its name. The bar hides when you scroll down and returns when you scroll up, and it is gone during a workout.
- A workout screen that is quick to use one-handed between sets (details below).

## Non-goals
- No new features, no data or store changes, no change to what is saved.
- The setup flow (onboarding) is restyled through the new colours and fonts only. The one-grid "Your week" layout from the first mockups is not part of this work.
- The home screen widget keeps its layout. Only its colours change to match.

## Anti-goals (a failure even if it works)
- Orange creeping back onto ordinary buttons, chips or headings.
- Logging a set taking more taps than today.
- Breaking the accessibility labels the tests and screen readers rely on.

## Approaches considered
1. **Re-theme the tokens only.** Change colours and fonts in `src/ui/theme.ts`, keep every screen's structure. Cheap, but the boxes, the 5-tab bar and the cramped workout screen stay. This misses why the owner asked.
2. **Tokens + shared components + the screens the owner saw (chosen).** New tokens, a borderless `Card`, a white primary `Button`, a custom tab bar, and rebuilt Home, Food header, Workout and You screens. The remaining screens pick up the look through the shared components.
3. **Rewrite every screen from scratch.** Most consistent, but a lot of risk and churn for screens the owner did not ask about.

## Design contract

### Colour (dark theme)
| Token | Value | Use |
|---|---|---|
| bg | #0C0C0D | screen background |
| surface | #17171A | the few filled areas (rest bar, sheets, tappable rows that need it) |
| surfaceRaised | #222226 | ring tracks, undo-done circle, number fields |
| border | #26262B | hairline dividers and outlines |
| text | #F4F4F5 | text, primary button fill |
| textMuted | #8D8D96 | secondary text |
| primary | #FF6B35 | done button, protein ring, progress lines only |
| onPrimary | #111111 | icon/text on orange |
| success, warning, danger | keep current values | status text only, never decoration |

- The light theme gets the same treatment: warm off-white background, black primary button, the same orange in the same three places. (My call: the app already has a light/dark/system setting, so it has to keep working.)
- `primarySoft` and `accent` are no longer used for decoration. Any screen that uses them for chips or headings switches to text/muted.

### Type
- Headings and big numbers: Space Grotesk 700 (already installed: `@expo-google-fonts/space-grotesk`).
- Body: Inter 400/600 (already installed: `@expo-google-fonts/inter`).
- Barlow and Barlow Condensed are removed from the font load in `src/app/_layout.tsx`, and their packages are removed once nothing imports them.
- Sizes: display 52/54 (today's workout name, screen titles), h1 34/38 (exercise name), number 30 (set weight and reps), body 16, caption 13–14. Sentence case.

### Shape and layout
- Primary button: full width, 56 high, pill radius, white fill, dark text.
- Secondary button: pill, 1px border, transparent.
- Icon buttons (⋯, You, close): 44×44 circle, 1px border.
- `Card` becomes borderless and backgroundless by default (spacing and dividers only). A filled variant stays for the rest bar and sheets.
- Screen padding 20; section gap 22–24; hairline dividers between sections.
- Touch targets ≥ 44px; set done button 56px.

## Screens

### Navigation (`src/app/(tabs)/_layout.tsx`)
- 4 tabs: Home, Food, Progress, You. History stops being a tab and becomes a row on the Progress screen that opens the existing History screen as a pushed screen (route moves out of `(tabs)`).
- "Profile" is renamed "You". Settings (units, rest alert, Health Connect, backup, updates, privacy and about) move to their own Settings screen, opened from a "Settings" row on You. (My call, carried over from the first round of mockups.)
- A custom `tabBar` draws the quiet bar: no background box, a fade from transparent to `bg` behind it, 24px icons, the active icon in `text` with its label (11px, 600), the inactive icons dimmed (#5E5E66) with no label.
- Hide on scroll: tab screens report their scroll direction to a small shared context. The bar slides out when scrolling down and back when scrolling up or at the top. A screen without scrolling leaves it visible.
- The active workout already lives outside the tabs (`src/app/workout/`), so the bar is not shown there.

### Home (`src/features/home/HomeScreen.tsx`)
In order:
1. A muted greeting line.
2. "Today · N exercises · about X min" with the workout name in display type.
3. The white Start workout button.
4. Two rings side by side with no boxes: protein (orange) and kcal (grey).
5. A divider, then the goal as a name, "80 of 100 kg" and a 3px orange line.
6. A divider, then at most one reminder row (body check / check-in / backup) with an arrow.
7. The daily fact in small muted text.

The What's new card and the update banner keep their behaviour and use the new row style.

### Food (`src/app/(tabs)/food.tsx` and its feature screen)
The header is the title "Food", the two rings, and the white Log food button. Below that, today's meals as a plain list with dividers, kcal on the right. The existing search, quick add, recipes and scan stay as secondary rows or buttons in the new style.

### Workout (`src/features/workout/ActiveWorkout.tsx`, `SetRow.tsx`)
- Top: muted "Push A · 24:13" and an outlined Finish pill.
- The current exercise is shown open: name in h1, "Exercise 1 of 5 · last time 77.5 kg × 8", and a ⋯ circle button. The ⋯ opens a sheet with How to, Plates (barbell lifts only), Machine taken, and Remove. These replace the four text buttons.
- Set rows have no box, with a divider between rows.
  - Done sets are dimmed and show a small grey check that undoes the set.
  - The current set shows weight and reps underlined. Tapping either opens a number field with the numeric keyboard, replacing the −/+ steppers. Then comes the 56px orange done button.
  - Later sets show muted numbers and an empty outlined circle.
- "+ Add a set" as a text button.
- The other exercises appear under "Up next" as plain rows. Tapping one makes it the current exercise.
- Warm-up sets stay as one muted line under the exercise name.
- The rest timer is a fixed strip along the bottom: "Rest" and a big countdown, an outlined +15s pill, a Skip text button, and a 3px orange progress line. The existing rest settings, saved per-exercise rest and alerts are unchanged.

### You and Settings (`src/features/profile/ProfileScreen.tsx`, new Settings screen)
- **You:** the title, then a short stats line (weight, body fat, gym days per week). Below it, rows for Body check, Your goal, Your week, Your routine, Gyms and Settings.
- **Settings:** the setting rows with their current value on the right. "Report a problem" keeps its rule: hidden while `REPORT_EMAIL` is empty.

### Everything else
Progress, History, Goal, Gyms, Routine, Schedule, Onboarding, Intro, Summary and the recipe screens pick up the look through the shared components, with a pass to remove orange from anything that isn't the done button, a ring or a progress line.

## Left to the builder
- Exact animation timing for the bar hiding and showing (keep it short, about 200ms).
- How the shared scroll context is wired, as long as screens without it still work.
- Icon set: keep `@expo/vector-icons/Ionicons` (outline variants), no new icon dependency.
- Updating screen tests whose queries depend on removed text buttons. Their accessibility labels should stay the same where the action still exists (for example "How to" becomes a sheet item with the same label).

## Constraints
- Expo SDK 58, expo-router Tabs, React Compiler lint rules (no Date.now in render, no setState in effects).
- Ship as 1.9.0 through the usual release steps (both APKs, publish-update.sh, `release/v1.9.0` branch, CHANGELOG, What's new card).
- Lint, typecheck and the full test suite pass before release.
