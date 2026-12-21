# Workout warm-up Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Warm-up becomes the default path and is built from today's exercises. Warm-up sets appear before every lift whose main muscle is cold.
**Spec:** `docs/superpowers/specs/2026-12-21-workout-warmup-design.md`

## Global Constraints
- No store or data changes. The workout clock starts at the first working set.
- `npx jest`, `npx tsc --noEmit` and `npx expo lint` pass after each task.

## Review Focus
1. **A session with only bodyweight or core exercises:** the warm-up still has cardio plus at least one move, and the screen renders.
2. **Opening the warm-up after the workout has started:** finishing it must not reset the clock (`startFirstSet` is a no-op once set).

### Task 1: Domain
- `needsWarmup(list: { kind: Exercise['kind']; muscles: Muscle[] }[], i: number): boolean` returns true for a strength exercise whose `muscles[0]` isn't in any earlier entry's muscles.
- `warmupRoutine(exercises: { name: string; kind: Exercise['kind']; muscles: Muscle[] }[], comeback: boolean): WarmupStep[]` builds cardio, then one prep step per exercise that `needsWarmup` (deduplicated by move), with the caps from the spec. When no move is added, it adds Dead bugs.
- Tests in `__tests__/domain/warmup.test.ts`:
  - Full body A gives squats for Leg Press, push-ups for Bench Press and pull-aparts for Lat Pulldown, and nothing for Lateral Raise, Curl or Pushdown.
  - The routine stays within the caps.
  - Comeback is longer.
  - A core-only day still has two steps.

### Task 2: Screens
- Add `startLifting()` in `src/features/workout/startLifting.ts`: notification permission, `startFirstSet`, then `router.replace('/workout/active')`.
- Change the WorkoutSetup footer buttons.
- WarmupScreen uses the exercises, and its finish and skip both call `startLifting`.
- `WarmupSets` shows the light chips when the weight is unknown.
- ActiveWorkout shows `WarmupSets` when `needsWarmup` is true and no set is done.
- Tests: setup buttons, warm-up skip starts lifting, unknown-weight chips, and warm-up sets on Bench Press as the second exercise but not on Lateral Raise.
