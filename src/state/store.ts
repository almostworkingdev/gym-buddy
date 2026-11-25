import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { createSession, reduceSession, summarizeSession, type SessionAction } from '@/domain/session';
import { withDefaults } from '@/domain/migrate';
import {
  emptyAppData, type AppData, type Exercise, type Gym, type Profile, type SessionSummary, type Settings, type Units,
} from '@/domain/types';

export interface AppActions {
  completeOnboarding(p: Profile): void;
  updateProfile(patch: Partial<Profile>): void;
  setUnits(u: Units): void;
  setTheme(t: Settings['theme']): void;
  upsertGym(g: Gym): void;
  deleteGym(id: string): void;
  addCustomExercise(e: Exercise): void;
  startSession(gymId: string): void;
  dispatchSession(a: SessionAction): void;
  finishSession(now: number): SessionSummary;
  discardSession(): void;
  deleteSession(id: string): void;
  replaceAll(d: AppData): void;
}
/** Not persisted: whether saved data has finished loading, and whether it was unreadable. */
export interface LoadStatus { loaded: boolean; loadFailed: boolean; }
export type AppState = AppData & AppActions & LoadStatus;

export const PERSIST_KEY = 'gym-buddy-v1';

export const RECOVERY_PREFIX = `${'gym-buddy-v1'}-recovered-`;

/** Copies an unreadable saved entry aside before anything can overwrite it. */
function keepRecoveryCopy(storage: StateStorage, done: () => void) {
  const finish = (raw: string | null) => {
    const r = raw === null ? null : storage.setItem(`${RECOVERY_PREFIX}${Date.now()}`, raw);
    if (r instanceof Promise) r.then(done, done); else done();
  };
  try {
    const raw = storage.getItem(PERSIST_KEY);
    if (raw !== null && typeof raw === 'object' && 'then' in raw) raw.then(finish, () => done());
    else finish(raw);
  } catch {
    done();
  }
}

export function createAppStore(storage: StateStorage) {
  let setStatus: (s: LoadStatus) => void = () => {};
  return create<AppState>()(
    persist(
      (set, get) => ({
        ...emptyAppData,
        loaded: false,
        loadFailed: false,
        completeOnboarding: (p) => set({ profile: p }),
        updateProfile: (patch) => {
          const cur = get().profile;
          if (cur) set({ profile: { ...cur, ...patch } });
        },
        setUnits: (units) => set({ settings: { ...get().settings, units } }),
        setTheme: (theme) => set({ settings: { ...get().settings, theme } }),
        upsertGym: (g) => {
          const gyms = get().gyms;
          set({ gyms: gyms.some((x) => x.id === g.id) ? gyms.map((x) => (x.id === g.id ? g : x)) : [...gyms, g] });
        },
        deleteGym: (id) => set({ gyms: get().gyms.filter((g) => g.id !== id) }),
        addCustomExercise: (e) => set({ customExercises: [...get().customExercises, { ...e, custom: true }] }),
        startSession: (gymId) => set({ active: createSession(gymId, Date.now()) }),
        dispatchSession: (a) => {
          const s = get().active;
          if (s) set({ active: reduceSession(s, a) });
        },
        finishSession: (now) => {
          const s = get().active;
          if (!s) throw new Error('No active session');
          const done = { ...s, finishedAt: now };
          const summary = summarizeSession(done, get().sessions, now);
          set({ active: null, sessions: [done, ...get().sessions] });
          return summary;
        },
        discardSession: () => set({ active: null }),
        deleteSession: (id) => set({ sessions: get().sessions.filter((s) => s.id !== id) }),
        replaceAll: (d) => set({ ...d }),
        ...((setStatus = (st) => set(st)), {}),
      }),
      {
        name: PERSIST_KEY,
        version: 2,
        migrate: (persisted) => withDefaults(persisted as AppData) as AppState,
        storage: createJSONStorage(() => storage),
        onRehydrateStorage: () => (_state, error) => {
          // Deferred: with synchronous storage this callback runs inside create(), which would
          // otherwise overwrite the status with the initial state.
          const report = (st: LoadStatus) => { void Promise.resolve().then(() => setStatus(st)); };
          if (error) keepRecoveryCopy(storage, () => report({ loaded: true, loadFailed: true }));
          else report({ loaded: true, loadFailed: false });
        },
        partialize: (s): AppData => ({
          version: s.version, profile: s.profile, settings: s.settings, gyms: s.gyms,
          sessions: s.sessions, active: s.active, customExercises: s.customExercises,
          schedule: s.schedule, routine: s.routine, targets: s.targets, training: s.training,
        }),
      },
    ),
  );
}
