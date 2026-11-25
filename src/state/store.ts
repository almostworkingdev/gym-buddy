import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { createSession, reduceSession, summarizeSession, type SessionAction } from '@/domain/session';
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
export type AppState = AppData & AppActions;

export const PERSIST_KEY = 'gym-buddy-v1';

export function createAppStore(storage: StateStorage) {
  return create<AppState>()(
    persist(
      (set, get) => ({
        ...emptyAppData,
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
      }),
      {
        name: PERSIST_KEY,
        storage: createJSONStorage(() => storage),
        partialize: (s): AppData => ({
          version: s.version, profile: s.profile, settings: s.settings, gyms: s.gyms,
          sessions: s.sessions, active: s.active, customExercises: s.customExercises,
        }),
      },
    ),
  );
}
