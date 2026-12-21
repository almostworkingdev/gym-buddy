export type Sex = 'male' | 'female';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type BuildId = 'cut' | 'lean' | 'muscle' | 'strength' | 'general';
export type InjuryId = 'knee' | 'lower_back' | 'shoulder' | 'wrist' | 'elbow' | 'neck' | 'hip' | 'ankle';
export type EquipmentId =
  | 'barbell_rack' | 'barbell' | 'dumbbells' | 'bench' | 'adjustable_bench' | 'cable_machine'
  | 'smith_machine' | 'leg_press' | 'lat_pulldown' | 'seated_row' | 'leg_extension' | 'leg_curl'
  | 'pec_deck' | 'pullup_bar' | 'dip_station' | 'kettlebells' | 'ez_bar'
  | 'treadmill' | 'bike' | 'rower' | 'elliptical' | 'stair_climber';
export type Muscle =
  | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'core' | 'cardio';
export type Units = 'metric' | 'imperial';

export interface Profile {
  name: string;
  dob: string; // YYYY-MM-DD
  sex: Sex;
  heightCm: number;
  weightKg: number;
  experience: Experience;
  injuries: InjuryId[];
  build: BuildId;
  measuringEnabled: boolean;
}
export type RestAlert = 'both' | 'vibrate' | 'sound';
export interface Settings { units: Units; theme: 'dark' | 'light' | 'system'; checkInDays?: 7 | 14; lastBackupAt?: number;
  /** Listen to shared recipe videos with the optional speech model: undefined = ask, 'off' = don't ask. */
  listenVideos?: 'on' | 'off';
  /** Read today's steps/active calories from Health Connect (Android). */
  healthConnect?: boolean;
  /** Last time the app checked GitHub for a newer build. */
  lastUpdateCheck?: number;
  /** How the rest timer tells you rest is over. Default: both. */
  restAlert?: RestAlert;
  /** Rest length (seconds) you chose for an exercise, by exercise id. */
  restSec?: Record<string, number>;
  /** Last version whose "What's new" was shown (or the version someone started on). */
  seenWhatsNew?: string }
export interface Gym {
  id: string;
  name: string;
  equipment: EquipmentId[];
  isHome: boolean;
  location?: { lat: number; lng: number };
}
export interface Exercise {
  id: string;
  name: string;
  kind: 'strength' | 'bodyweight' | 'cardio';
  muscles: Muscle[];
  equipment: EquipmentId[]; // all required
  avoidWith: InjuryId[];
  alternatives: string[];
  howTo: string[];
  custom?: boolean;
}
export interface SetLog {
  id: string;
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  distanceKm: number | null;
  level: number | null;
  done: boolean;
  completedAt?: number;
  target?: { weightKg: number | null; reps: number | null };
}
export interface ExerciseLog { id: string; exerciseId: string; sets: SetLog[]; }
export interface Pause { start: number; end?: number; }
export interface Session {
  id: string;
  gymId: string;
  openedAt: number;
  firstSetAt?: number;
  pauses: Pause[];
  finishedAt?: number;
  exercises: ExerciseLog[];
  plan?: SessionPlan;
}
export type Intensity = 'easy' | 'medium' | 'hard' | 'buildup';
export type DayType = 'office' | 'home' | 'off';
export interface DaySchedule { type: DayType; start: string; end: string; commuteMin: number } // 'HH:MM'
export interface Schedule {
  days: DaySchedule[]; // 7 entries, index 0 = Monday
  trainPref: 'before' | 'lunch' | 'after' | 'any';
  gymDays: number[]; // 0 = Monday, sorted
  gymDaysCustom: boolean;
  reminder: { enabled: boolean; time: string };
}
export type SlotId = string;
export interface RoutineSlot { slot: SlotId; exerciseId: string }
export interface RoutineDay { id: string; name: string; slots: RoutineSlot[]; finisherMin: number }
export interface Routine {
  days: RoutineDay[];
  nextIndex: number;
  basis: { build: BuildId; experience: Experience; daysPerWeek: number; gymId?: string };
}
export interface Target { weightKg: number | null; reps: number; failStreak: number }
export interface Training {
  targetMinutes: number;
  recent: { ratio: number; wantedMore: boolean }[]; // newest first, max 3
  /** Easing back in after a break: 2 lighter weeks from this date. */
  comeback?: { startedAt: number };
}
export interface SessionPlan {
  routineDayId: string | null;
  intensity: Intensity;
  /** Easing-back-in week (1 or 2) when this session was planned. */
  comeback?: 1 | 2;
  targetMinutes: number;
  plannedSets: number;
  endedEarly?: boolean;
  wantedMore?: boolean;
  reached?: { startFactor: number; endFactor: number };
}

export type MeasureKey = 'neck' | 'chest' | 'arm' | 'waist' | 'hips' | 'thigh';
export type CheckIn = { feel: 'easy' | 'right' | 'hard'; energy: number; sleep: number } | { skipped: true };
export interface BodyLog {
  id: string;
  at: number;
  weightKg?: number;
  cm?: Partial<Record<MeasureKey, number>>;
  photo?: string; // file uri in the app's document folder; not in backups
  checkIn?: CheckIn;
}

/** Nutrients per 100 g. */
export interface Per100 { protein: number; kcal: number; carbs?: number; fat?: number }
export interface Food {
  id: string; name: string; per100: Per100;
  servingG?: number; servingName?: string; barcode?: string;
  source: 'table' | 'custom' | 'off';
}
/** A logged item. Protein/kcal are a snapshot so later edits to a food don't rewrite history. */
export interface FoodEntry { id: string; at: number; foodId?: string; recipeId?: string; name: string; grams?: number; protein: number; kcal: number }
export interface Recipe {
  id: string; name: string; ingredients: { foodId: string; grams: number }[]; steps: string[];
  portions: number; link?: string; caption?: string; createdAt: number;
}
export interface FoodData { entries: FoodEntry[]; foods: Food[] /* custom + scanned */; recipes: Recipe[]; targets?: { protein?: number; kcal?: number } }

export interface PR { exerciseId: string; kind: 'weight' | 'e1rm' | 'duration' | 'distance'; value: number; }
export interface SessionSummary {
  trainingMs: number;
  setupAndPauseMs: number;
  volumeKg: number;
  setsDone: number;
  prs: PR[];
  buildUp?: { startFactor: number; endFactor: number };
}
export type GoalPartKey = 'bodyFat' | 'ffmi' | 'bench' | 'squat' | 'deadlift' | 'weeks' | 'waistToHeight';
export interface GoalPart { key: GoalPartKey; start: number | null; target: number; lowerIsBetter: boolean }
export interface Goal {
  build: BuildId;
  sex: Sex;
  startedAt: number;
  parts: GoalPart[];
  guard?: { key: 'bodyFat'; max: number };
  stage: number;
  mode: 'goal' | 'stay';
  reachedAt?: number;
  /** Milestones (25/50/75/100) already celebrated in this stage. */
  milestones: number[];
  /** Stay fit: consecutive weeks in range, and the last week counted (local Monday, YYYY-MM-DD). */
  stayWeeks?: number;
  stayWeek?: string;
}
export type ChallengeId = 'protein5' | 'workouts3' | 'liftPr' | 'measure' | 'kcal5' | 'steps4' | 'workouts4' | 'protein7';
export interface ChallengeState {
  week: string; // local Monday, YYYY-MM-DD
  ids: ChallengeId[];
  done: Partial<Record<ChallengeId, number>>;
  total: number;
  /** Days (YYYY-MM-DD) Health Connect showed 7,000+ steps — a yes/no per day, not the raw counts. */
  stepDays: string[];
  /** Days (YYYY-MM-DD) where food eaten was within 10% of the calorie target shown that day. */
  kcalDays: string[];
}
export interface AppData {
  version: 1;
  profile: Profile | null;
  settings: Settings;
  gyms: Gym[];
  sessions: Session[]; // finished, newest first
  active: Session | null;
  customExercises: Exercise[];
  schedule: Schedule | null;
  routine: Routine | null;
  targets: Record<string, Target>;
  training: Training;
  bodyLogs: BodyLog[]; // newest first
  facts: { seed: number; seen: string[]; today?: { day: string; id: string } };
  food: FoodData;
  goal: Goal | null;
  challenges: ChallengeState;
}

export const emptyAppData: AppData = {
  version: 1,
  profile: null,
  settings: { units: 'metric', theme: 'dark', checkInDays: 7 },
  gyms: [],
  sessions: [],
  active: null,
  customExercises: [],
  schedule: null,
  routine: null,
  targets: {},
  training: { targetMinutes: 60, recent: [] },
  bodyLogs: [],
  facts: { seed: 0, seen: [] },
  food: { entries: [], foods: [], recipes: [] },
  goal: null,
  challenges: { week: '', ids: [], done: {}, total: 0, stepDays: [], kcalDays: [] },
};
