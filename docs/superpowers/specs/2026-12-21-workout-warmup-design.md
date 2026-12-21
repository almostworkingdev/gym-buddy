# Warm-up for the workout you're about to do

## Why
The owner followed the app at the gym and went straight into working sets. The warm-up existed, but it was an optional card on "Getting set up", and the big button skipped it. It was also generic (moves by muscle group). Warm-up sets showed only for the first lift, and only when the app knew the weight, so a first workout had none.

## Goals
- Warming up is the default path. Skipping it is one clear tap.
- The warm-up is built from today's exercises.
- Every lift whose main muscle isn't warm yet gets warm-up sets, including the first time, when no weight is known.

## Non-goals
- Warm-up time isn't logged, and the workout clock still starts at the first working set.
- No store or data changes.

## Approaches
1. **Default path, built from today's exercises (picked).** The warm-up is the primary button and skip is secondary. Both lead straight into the workout.
2. A forced warm-up with no skip. Rejected: some days you're already warm.
3. Keep the optional card and only restyle it. Rejected: that is what failed at the gym.

## Design
- **Getting set up:** the footer has a primary "Warm up · about N min" button that opens the warm-up, and a secondary "Skip warm-up, start lifting" button that starts the workout. The old card goes.
- **Warm-up screen:**
  - Easy cardio first: 150 s, or 300 s when easing back in.
  - Then one prep move for each of today's exercises whose main muscle (its first listed muscle) isn't warm yet, in workout order. The step is named "<move> · for <exercise>".
  - A muscle counts as warm once an earlier exercise in the list works it.
  - Prep moves by main muscle:
    - quads or glutes: Bodyweight squats
    - hamstrings: Hip hinges
    - chest: Wall or incline push-ups
    - shoulders: Arm circles and wall slides
    - back: Band pull-aparts or arm swings
    - biceps or triceps: Arm circles
    - calves: Calf raises
    - core and cardio: none
  - The routine is capped at 360 s, or 540 s when easing back in.
  - "Finish warm-up" and "Skip warm-up" both start the workout and open it.
- **Warm-up sets:** they show above the working sets of every strength exercise whose main muscle isn't warm yet, until a working set is ticked.
  - Known weight: 50 % × 8, 70 % × 5, 85 % × 2 (unchanged).
  - Unknown weight: "Light × 12", then "A bit heavier × 6".

## Left to the builder
Exact prep-move wording.
