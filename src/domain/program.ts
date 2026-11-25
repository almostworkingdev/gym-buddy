import { availableExercises } from './catalog';
import type { BuildId, Exercise, Experience, Gym, InjuryId, Profile, Routine, SlotId } from './types';
import { newId } from './units';

export interface BuildParams {
  repLow: number; repHigh: number; repTarget: number; restSec: number; baseSets: number;
  stepCompound: number; stepOther: number; finisherMin: number;
}

export const BUILD_PARAMS: Record<BuildId, BuildParams> = {
  strength: { repLow: 3, repHigh: 6, repTarget: 5, restSec: 180, baseSets: 4, stepCompound: 5, stepOther: 2.5, finisherMin: 0 },
  muscle: { repLow: 8, repHigh: 12, repTarget: 10, restSec: 90, baseSets: 3, stepCompound: 2.5, stepOther: 2.5, finisherMin: 0 },
  general: { repLow: 8, repHigh: 12, repTarget: 10, restSec: 75, baseSets: 3, stepCompound: 2.5, stepOther: 2.5, finisherMin: 0 },
  lean: { repLow: 10, repHigh: 15, repTarget: 12, restSec: 60, baseSets: 3, stepCompound: 2.5, stepOther: 2.5, finisherMin: 10 },
  cut: { repLow: 12, repHigh: 15, repTarget: 12, restSec: 45, baseSets: 3, stepCompound: 2.5, stepOther: 2.5, finisherMin: 15 },
};

export function setsFor(build: BuildId, experience: Experience): number {
  const base = BUILD_PARAMS[build].baseSets;
  if (experience === 'beginner') return Math.max(2, base - 1);
  if (experience === 'advanced') return base + 1;
  return base;
}

export function daysPerWeek(build: BuildId, experience: Experience): number {
  if (experience === 'beginner') return 3;
  if (experience === 'intermediate') return build === 'general' ? 3 : 4;
  return build === 'general' ? 4 : 5;
}

/** Movement slots; candidates in preference order, always ending with a no-equipment option. */
export const SLOTS: Record<SlotId, { name: string; compound: boolean; candidates: string[] }> = {
  squat: { name: 'Squat', compound: true, candidates: ['back_squat', 'leg_press', 'smith_squat', 'goblet_squat', 'bodyweight_squat'] },
  hinge: { name: 'Hinge', compound: true, candidates: ['deadlift', 'rdl_db', 'hip_thrust', 'kb_swing', 'glute_bridge'] },
  lunge: { name: 'Single-leg', compound: true, candidates: ['split_squat', 'lunge'] },
  h_push: { name: 'Chest press', compound: true, candidates: ['bench_press', 'db_bench_press', 'smith_bench_press', 'dips', 'push_up'] },
  incline_push: { name: 'Incline press', compound: true, candidates: ['incline_db_press', 'smith_bench_press', 'db_bench_press', 'knee_push_up'] },
  v_push: { name: 'Overhead press', compound: true, candidates: ['overhead_press', 'db_shoulder_press', 'pike_push_up'] },
  h_pull: { name: 'Row', compound: true, candidates: ['barbell_row', 'seated_cable_row', 'db_row', 'inverted_row_table'] },
  v_pull: { name: 'Pull-down', compound: true, candidates: ['lat_pulldown', 'pull_up', 'db_row', 'inverted_row_table'] },
  quad_iso: { name: 'Quads', compound: false, candidates: ['leg_extension', 'goblet_squat', 'wall_sit'] },
  ham_iso: { name: 'Hamstrings', compound: false, candidates: ['leg_curl', 'rdl_db', 'glute_bridge'] },
  glutes: { name: 'Glutes', compound: false, candidates: ['hip_thrust', 'glute_bridge'] },
  calves: { name: 'Calves', compound: false, candidates: ['calf_raise_db', 'calf_raise'] },
  chest_iso: { name: 'Chest fly', compound: false, candidates: ['pec_deck_fly', 'cable_fly', 'knee_push_up'] },
  side_delt: { name: 'Side delts', compound: false, candidates: ['lateral_raise', 'cable_lateral_raise', 'pike_push_up'] },
  rear_delt: { name: 'Rear delts', compound: false, candidates: ['face_pull', 'reverse_snow_angel'] },
  biceps: { name: 'Biceps', compound: false, candidates: ['db_curl', 'ez_curl', 'barbell_curl', 'cable_curl', 'hammer_curl', 'towel_curl'] },
  triceps: { name: 'Triceps', compound: false, candidates: ['tricep_pushdown', 'skull_crusher', 'oh_db_extension', 'bench_dip'] },
  core: { name: 'Core', compound: false, candidates: ['plank', 'cable_crunch', 'hanging_leg_raise', 'dead_bug'] },
};

const UPPER_A = { name: 'Upper A', slots: ['h_push', 'h_pull', 'v_push', 'v_pull', 'side_delt', 'biceps', 'triceps'] };
const LOWER_A = { name: 'Lower A', slots: ['squat', 'ham_iso', 'lunge', 'quad_iso', 'calves', 'core'] };
const UPPER_B = { name: 'Upper B', slots: ['incline_push', 'v_pull', 'h_pull', 'chest_iso', 'rear_delt', 'triceps', 'biceps'] };
const LOWER_B = { name: 'Lower B', slots: ['hinge', 'squat', 'glutes', 'ham_iso', 'calves', 'core'] };
const FULL_A = { name: 'Full body A', slots: ['squat', 'h_push', 'v_pull', 'side_delt', 'biceps', 'core', 'triceps'] };
const FULL_B = { name: 'Full body B', slots: ['hinge', 'v_push', 'h_pull', 'lunge', 'triceps', 'core', 'chest_iso'] };
const FULL_C = { name: 'Full body C', slots: ['squat', 'incline_push', 'v_pull', 'ham_iso', 'rear_delt', 'biceps', 'core'] };

export const SPLITS: Record<number, { name: string; slots: SlotId[] }[]> = {
  2: [FULL_A, FULL_B],
  3: [FULL_A, FULL_B, FULL_C],
  4: [UPPER_A, LOWER_A, UPPER_B, LOWER_B],
  5: [
    { name: 'Push', slots: ['h_push', 'v_push', 'incline_push', 'side_delt', 'triceps', 'chest_iso'] },
    { name: 'Pull', slots: ['hinge', 'v_pull', 'h_pull', 'rear_delt', 'biceps', 'core'] },
    { name: 'Legs', slots: ['squat', 'lunge', 'ham_iso', 'quad_iso', 'calves', 'core'] },
    { ...UPPER_A, name: 'Upper' },
    { ...LOWER_B, name: 'Lower' },
  ],
};

/** The exercise to use for a slot at this gym: the preferred one if possible, else the first available candidate. */
export function resolveSlot(
  slot: SlotId, preferred: string | null, gym: Gym, injuries: InjuryId[], custom: Exercise[], exclude: Set<string> = new Set(),
): string | null {
  const ok = new Set(availableExercises(gym, injuries, custom).map((e) => e.id));
  if (preferred && ok.has(preferred) && !exclude.has(preferred)) return preferred;
  return SLOTS[slot]?.candidates.find((id) => ok.has(id) && !exclude.has(id)) ?? null;
}

export function generateRoutine(profile: Profile, gym: Gym, custom: Exercise[]): Routine {
  const count = daysPerWeek(profile.build, profile.experience);
  const days = SPLITS[Math.min(5, Math.max(2, count))].map((tpl) => {
    const used = new Set<string>();
    const slots = tpl.slots.flatMap((slot) => {
      const id = resolveSlot(slot, null, gym, profile.injuries, custom, used);
      if (!id) return [];
      used.add(id);
      return [{ slot, exerciseId: id }];
    });
    return { id: newId(), name: tpl.name, slots, finisherMin: BUILD_PARAMS[profile.build].finisherMin };
  });
  return { days, nextIndex: 0, basis: { build: profile.build, experience: profile.experience, daysPerWeek: count, gymId: gym.id } };
}
