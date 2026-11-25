import { createAppStore } from '@/state/store';
import type { StateStorage } from 'zustand/middleware';
import type { Profile } from '@/domain/types';

function memoryStorage(): StateStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const profile: Profile = {
  name: 'Jordan', dob: '1999-01-01', sex: 'male', heightCm: 180, weightKg: 80,
  experience: 'beginner', injuries: [], build: 'general', measuringEnabled: false,
};

it('completeOnboarding stores the profile', () => {
  const s = createAppStore(memoryStorage());
  s.getState().completeOnboarding(profile);
  expect(s.getState().profile?.name).toBe('Jordan');
});

it('setUnits does not touch stored sessions', () => {
  const s = createAppStore(memoryStorage());
  s.getState().startSession('g');
  s.getState().dispatchSession({ type: 'addExercise', exerciseId: 'bench_press' });
  s.getState().finishSession(1000);
  const before = JSON.stringify(s.getState().sessions);
  s.getState().setUnits('imperial');
  expect(JSON.stringify(s.getState().sessions)).toBe(before);
  expect(s.getState().settings.units).toBe('imperial');
});

it('an active session survives a restart', async () => {
  const storage = memoryStorage();
  const a = createAppStore(storage);
  a.getState().startSession('g');
  a.getState().dispatchSession({ type: 'startFirstSet', now: 123 });
  const b = createAppStore(storage);
  await b.persist.rehydrate();
  expect(b.getState().active?.firstSetAt).toBe(123);
  expect(b.getState().active?.id).toBe(a.getState().active?.id);
});

it('finishSession moves active to the front of history and returns a summary', () => {
  const s = createAppStore(memoryStorage());
  s.getState().startSession('g');
  const id = s.getState().active!.id;
  const sum = s.getState().finishSession(5000);
  expect(s.getState().active).toBeNull();
  expect(s.getState().sessions[0].id).toBe(id);
  expect(s.getState().sessions[0].finishedAt).toBe(5000);
  expect(sum.setsDone).toBe(0);
});

it('deleting a gym keeps its past sessions', () => {
  const s = createAppStore(memoryStorage());
  s.getState().upsertGym({ id: 'g', name: 'Zone', equipment: [], isHome: false });
  s.getState().startSession('g');
  s.getState().finishSession(1);
  s.getState().deleteGym('g');
  expect(s.getState().gyms).toHaveLength(0);
  expect(s.getState().sessions).toHaveLength(1);
});

it('upsertGym replaces by id', () => {
  const s = createAppStore(memoryStorage());
  s.getState().upsertGym({ id: 'g', name: 'A', equipment: [], isHome: false });
  s.getState().upsertGym({ id: 'g', name: 'B', equipment: [], isHome: false });
  expect(s.getState().gyms.map((g) => g.name)).toEqual(['B']);
});

it('persists only app data, not functions', () => {
  const storage = memoryStorage();
  const s = createAppStore(storage);
  s.getState().completeOnboarding(profile);
  const saved = JSON.parse([...storage.data.values()][0]).state;
  expect(Object.keys(saved).sort()).toEqual(
    ['active', 'customExercises', 'gyms', 'profile', 'routine', 'schedule', 'sessions', 'settings', 'targets', 'training', 'version'],
  );
});

describe('corrupted saved data', () => {
  it('finishes loading, flags the failure and keeps a copy of the raw data', async () => {
    const storage = memoryStorage();
    storage.data.set('gym-buddy-v1', '{"state":{"profile":'); // truncated write
    const s = createAppStore(storage); // loads once on creation, like the app
    await new Promise((r) => setTimeout(r, 0));
    expect(s.getState().loaded).toBe(true);
    expect(s.getState().loadFailed).toBe(true);
    const copies = [...storage.data.entries()].filter(([k]) => k.startsWith('gym-buddy-v1-recovered-'));
    expect(copies).toHaveLength(1);
    expect(copies[0][1]).toBe('{"state":{"profile":');
  });

  it('marks a normal load as not failed', async () => {
    const s = createAppStore(memoryStorage());
    await s.persist.rehydrate();
    expect(s.getState().loadFailed).toBe(false);
  });
});

it('upgrades state saved by v1.0.0', async () => {
  const storage = memoryStorage();
  storage.data.set('gym-buddy-v1', JSON.stringify({ state: { version: 1, profile, settings: { units: 'metric', theme: 'dark' }, gyms: [], sessions: [], active: null, customExercises: [] }, version: 0 }));
  const s = createAppStore(storage);
  await new Promise((r) => setTimeout(r, 0));
  expect(s.getState().profile?.name).toBe('Jordan');
  expect(s.getState().training.targetMinutes).toBe(60);
  expect(s.getState().targets).toEqual({});
});
