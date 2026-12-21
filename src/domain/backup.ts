import { EQUIPMENT } from './catalog';
import { withDefaults } from './migrate';
import type { AppData } from './types';

export const BACKUP_KIND = 'gym-buddy-backup';
export const BACKUP_VERSION = 1;

export type ParseResult =
  | { ok: true; data: AppData }
  | { ok: false; reason: 'not_json' | 'not_gym_buddy' | 'newer_version' | 'invalid' };

export function serializeBackup(d: AppData, now: Date): string {
  return JSON.stringify({ kind: BACKUP_KIND, version: BACKUP_VERSION, exportedAt: now.toISOString(), data: d });
}

const pad = (n: number) => String(n).padStart(2, '0');
export function backupFileName(now: Date): string {
  return `gymbuddy-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

// --- shape validation -------------------------------------------------------
type V = (x: unknown) => boolean;
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const str: V = (x) => typeof x === 'string';
const num: V = (x) => typeof x === 'number' && Number.isFinite(x);
const bool: V = (x) => typeof x === 'boolean';
const nullable = (v: V): V => (x) => x === null || v(x);
const optional = (v: V): V => (x) => x === undefined || v(x);
const arr = (v: V): V => (x) => Array.isArray(x) && x.every(v);
const oneOf = (...vals: string[]): V => (x) => typeof x === 'string' && vals.includes(x);
const shape = (spec: Record<string, V>): V => (x) => isObj(x) && Object.entries(spec).every(([k, v]) => v(x[k]));

const equipmentId: V = (x) => typeof x === 'string' && x in EQUIPMENT;
const setLog = shape({ id: str, weightKg: nullable(num), reps: nullable(num), durationSec: nullable(num), distanceKm: nullable(num), level: nullable(num), done: bool, completedAt: optional(num), target: optional(shape({ weightKg: nullable(num), reps: nullable(num) })) });
const session = shape({
  id: str, gymId: str, openedAt: num, firstSetAt: optional(num), finishedAt: optional(num),
  pauses: arr(shape({ start: num, end: optional(num) })),
  exercises: arr(shape({ id: str, exerciseId: str, sets: arr(setLog) })),
  plan: optional(shape({ routineDayId: nullable(str), intensity: oneOf('easy', 'medium', 'hard', 'buildup'), targetMinutes: num, plannedSets: num, endedEarly: optional(bool), wantedMore: optional(bool), reached: optional(shape({ startFactor: num, endFactor: num })) })),
});
const exercise = shape({ id: str, name: str, kind: oneOf('strength', 'bodyweight', 'cardio'), muscles: arr(str), equipment: arr(str), avoidWith: arr(str), alternatives: arr(str), howTo: arr(str), custom: optional(bool) });
const profile = shape({ name: str, dob: str, sex: oneOf('male', 'female'), heightCm: num, weightKg: num, experience: oneOf('beginner', 'intermediate', 'advanced'), injuries: arr(str), build: oneOf('cut', 'lean', 'muscle', 'strength', 'general'), measuringEnabled: bool });
const appData = shape({
  version: (x) => x === 1,
  profile: nullable(profile),
  settings: shape({ units: oneOf('metric', 'imperial'), theme: oneOf('dark', 'light', 'system'), checkInDays: optional((x) => x === 7 || x === 14), lastBackupAt: optional(num), listenVideos: optional((x) => x === 'on' || x === 'off'), healthConnect: optional((x) => typeof x === 'boolean'), lastUpdateCheck: optional(num), restAlert: optional(oneOf('both', 'vibrate', 'sound')), restSec: optional((x) => isObj(x) && Object.values(x).every(num)), seenWhatsNew: optional(str) }),
  gyms: arr(shape({ id: str, name: str, equipment: arr(equipmentId), isHome: bool, location: optional(shape({ lat: num, lng: num })) })),
  sessions: arr(session),
  active: nullable(session),
  customExercises: arr(exercise),
  schedule: optional(nullable(shape({
    days: (x) => Array.isArray(x) && x.length === 7 && arr(shape({ type: oneOf('office', 'home', 'off'), start: str, end: str, commuteMin: num }))(x),
    trainPref: oneOf('before', 'lunch', 'after', 'any'), gymDays: arr(num), gymDaysCustom: bool,
    reminder: shape({ enabled: bool, time: str }),
  }))),
  routine: optional(nullable(shape({
    days: arr(shape({ id: str, name: str, slots: arr(shape({ slot: str, exerciseId: str })), finisherMin: num })),
    nextIndex: num,
    basis: shape({ build: oneOf('cut', 'lean', 'muscle', 'strength', 'general'), experience: oneOf('beginner', 'intermediate', 'advanced'), daysPerWeek: num, gymId: optional(str) }),
  }))),
  targets: optional((x) => isObj(x) && Object.values(x).every(shape({ weightKg: nullable(num), reps: num, failStreak: num }))),
  bodyLogs: optional(arr(shape({
    id: str, at: num, weightKg: optional(num), photo: optional(str),
    cm: optional((x) => isObj(x) && Object.values(x).every(num)),
    checkIn: optional((x) => shape({ skipped: (v) => v === true })(x) || shape({ feel: oneOf('easy', 'right', 'hard'), energy: num, sleep: num })(x)),
  }))),
  food: optional(shape({
    entries: arr(shape({ id: str, at: num, foodId: optional(str), recipeId: optional(str), name: str, grams: optional(num), protein: num, kcal: num })),
    foods: arr(shape({ id: str, name: str, per100: shape({ protein: num, kcal: num, carbs: optional(num), fat: optional(num) }), servingG: optional(num), servingName: optional(str), barcode: optional(str), source: oneOf('table', 'custom', 'off') })),
    recipes: arr(shape({ id: str, name: str, ingredients: arr(shape({ foodId: str, grams: num })), steps: arr(str), portions: num, link: optional(str), caption: optional(str), createdAt: num })),
    targets: optional(shape({ protein: optional(num), kcal: optional(num) })),
  })),
  goal: optional((x) => x === null || shape({ build: str, sex: str, startedAt: num, parts: arr(shape({ key: str, start: nullable(num), target: num, lowerIsBetter: bool })), stage: num, mode: oneOf('goal', 'stay'), milestones: arr(num) })(x)),
  challenges: optional(shape({ week: str, ids: arr(str), done: (x) => isObj(x) && Object.values(x).every(num), total: num, stepDays: arr(str), kcalDays: optional(arr(str)) })),
  facts: optional(shape({ seed: num, seen: arr(str), today: optional(shape({ day: str, id: str })) })),
  training: optional(shape({ targetMinutes: num, recent: arr(shape({ ratio: num, wantedMore: bool })), comeback: optional(shape({ startedAt: num })) })),
});

export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, reason: 'not_json' }; }
  if (!isObj(raw) || raw.kind !== BACKUP_KIND) return { ok: false, reason: 'not_gym_buddy' };
  if (typeof raw.version !== 'number') return { ok: false, reason: 'invalid' };
  if (raw.version > BACKUP_VERSION) return { ok: false, reason: 'newer_version' };
  if (!appData(raw.data)) return { ok: false, reason: 'invalid' };
  return { ok: true, data: withDefaults(raw.data as AppData) };
}

export const BACKUP_MESSAGES: Record<Exclude<ParseResult, { ok: true }>['reason'], string> = {
  not_json: "That file couldn't be read. Is it the right file?",
  not_gym_buddy: "That file isn't a Gym Buddy backup.",
  newer_version: 'This backup is from a newer version of Gym Buddy — update the app first.',
  invalid: 'That backup looks damaged, so nothing was changed.',
};
