import { emptyAppData } from '@/domain/types';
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
    ['active', 'bodyLogs', 'challenges', 'customExercises', 'facts', 'food', 'goal', 'gyms', 'profile', 'routine', 'schedule', 'sessions', 'settings', 'targets', 'training', 'version'],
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

describe('planned training', () => {
  const ready = () => {
    const s = createAppStore(memoryStorage());
    s.getState().completeOnboarding({ ...profile, build: 'muscle', experience: 'intermediate' });
    s.getState().upsertGym({ id: 'g', name: 'Zone', equipment: ['barbell', 'bench', 'dumbbells', 'seated_row', 'lat_pulldown', 'cable_machine'], isHome: false });
    s.getState().generateRoutineFor('g');
    return s;
  };
  const tickAll = (s: ReturnType<typeof ready>) => {
    for (const l of s.getState().active!.exercises) for (const x of l.sets) {
      s.getState().dispatchSession({ type: 'updateSet', logId: l.id, setId: x.id, patch: { weightKg: x.weightKg ?? 20, reps: x.reps } });
      s.getState().dispatchSession({ type: 'toggleSetDone', logId: l.id, setId: x.id, now: 1 });
    }
  };

  it('starts a planned session without starting the clock', () => {
    const s = ready();
    s.getState().startPlannedSession('g', 'medium', 100);
    const a = s.getState().active!;
    expect(a.plan).toMatchObject({ intensity: 'medium', targetMinutes: 60 });
    expect(a.plan!.routineDayId).toBe(s.getState().routine!.days[0].id);
    expect(a.exercises.length).toBeGreaterThan(1);
    expect(a.firstSetAt).toBeUndefined();
  });

  it('finishing a planned medium session sets targets, then raises them; advances the routine', () => {
    const s = ready();
    s.getState().startPlannedSession('g', 'medium', 0);
    const firstId = s.getState().active!.exercises[0].exerciseId;
    tickAll(s);
    s.getState().finishSession(10);
    const t1 = s.getState().targets[firstId];
    expect(t1).toBeDefined();
    expect(s.getState().routine!.nextIndex).toBe(1);
    // second time through the same day: everything hit → raised
    s.getState().updateRoutineDay(s.getState().routine!.days[1]);
    s.setState({ routine: { ...s.getState().routine!, nextIndex: 0 } });
    s.getState().startPlannedSession('g', 'medium', 20);
    tickAll(s);
    s.getState().finishSession(30);
    const t2 = s.getState().targets[firstId];
    if (t1.weightKg !== null) expect(t2.weightKg).toBeGreaterThan(t1.weightKg);
    else expect(t2.reps).toBeGreaterThan(t1.reps);
  });

  it('leaves targets and routine alone for freestyle sessions', () => {
    const s = ready();
    s.getState().startSession('g');
    s.getState().dispatchSession({ type: 'addExercise', exerciseId: 'bench_press' });
    tickAll(s);
    s.getState().finishSession(5);
    expect(s.getState().targets).toEqual({});
    expect(s.getState().routine!.nextIndex).toBe(0);
  });

  it('records an early finish', () => {
    const s = ready();
    s.getState().startPlannedSession('g', 'easy', 0);
    s.getState().finishSession(5, { endedEarly: true });
    expect(s.getState().sessions[0].plan!.endedEarly).toBe(true);
  });

  it('lowers a target and the remaining sets of that exercise', () => {
    const s = ready();
    s.setState({ targets: { bench_press: { weightKg: 60, reps: 10, failStreak: 0 } } });
    s.getState().startPlannedSession('g', 'medium', 0);
    s.getState().lowerExerciseTarget('bench_press');
    expect(s.getState().targets.bench_press.weightKg).toBe(55);
    const bench = s.getState().active!.exercises.find((l) => l.exerciseId === 'bench_press');
    if (bench) expect(bench.sets.every((x) => x.weightKg === 55)).toBe(true);
  });

  it('notifies on schedule changes', () => {
    const onScheduleChange = jest.fn();
    const s = createAppStore(memoryStorage(), { onScheduleChange });
    const sched = { days: [], trainPref: 'after' as const, gymDays: [1], gymDaysCustom: true, reminder: { enabled: true, time: '17:30' } };
    s.getState().setSchedule(sched);
    expect(onScheduleChange).toHaveBeenCalledWith(sched);
  });

  it('keeps the build-up reveal on the saved session', () => {
    const s = ready();
    s.setState({ targets: { bench_press: { weightKg: 100, reps: 10, failStreak: 0 } } });
    s.getState().startPlannedSession('g', 'buildup', 0);
    tickAll(s);
    const sum = s.getState().finishSession(9);
    expect(sum.buildUp).toEqual({ startFactor: 0.75, endFactor: 1.05 });
  });
});

describe('review fixes: routine built at home', () => {
  it('rebuilds for the real gym on the first planned session there', () => {
    const s = createAppStore(memoryStorage());
    s.getState().completeOnboarding({ ...profile, build: 'muscle' });
    s.getState().generateRoutineFor('home');
    s.getState().upsertGym({ id: 'g', name: 'Zone', equipment: ['barbell', 'bench', 'barbell_rack', 'dumbbells'], isHome: false });
    s.getState().startPlannedSession('g', 'medium', 0);
    expect(s.getState().routine!.basis.gymId).toBe('g');
    expect(s.getState().active!.exercises.map((l) => l.exerciseId)).toContain('back_squat');
  });
  it('does not rebuild a routine the user has already trained with', () => {
    const s = createAppStore(memoryStorage());
    s.getState().completeOnboarding({ ...profile, build: 'muscle' });
    s.getState().generateRoutineFor('home');
    s.getState().startPlannedSession('home', 'medium', 0);
    s.getState().finishSession(1);
    s.getState().upsertGym({ id: 'g', name: 'Zone', equipment: ['barbell', 'bench', 'barbell_rack'], isHome: false });
    s.getState().startPlannedSession('g', 'medium', 2);
    expect(s.getState().routine!.basis.gymId).toBe('home');
  });
});

describe('plan-2 minors', () => {
  const ready = () => {
    const onScheduleChange = jest.fn();
    const s = createAppStore(memoryStorage(), { onScheduleChange });
    s.getState().completeOnboarding({ ...profile, build: 'muscle', experience: 'intermediate' });
    s.getState().generateRoutineFor('home');
    return { s, onScheduleChange };
  };
  it('3: finishing advances from the day actually trained, even after a rebuild', () => {
    const { s } = ready();
    s.getState().startPlannedSession('home', 'medium', 0);
    s.getState().generateRoutineFor('home'); // rebuilt mid-workout
    s.getState().finishSession(1);
    expect(s.getState().routine!.nextIndex).toBe(0);
  });
  it('3: normal finish moves to the day after the one trained', () => {
    const { s } = ready();
    s.setState({ routine: { ...s.getState().routine!, nextIndex: 2 } });
    s.getState().startPlannedSession('home', 'medium', 0);
    s.getState().finishSession(1);
    expect(s.getState().routine!.nextIndex).toBe(3);
  });
  it('5: restoring a backup re-syncs reminders', () => {
    const { s, onScheduleChange } = ready();
    const schedule = { ...s.getState().schedule, days: [], trainPref: 'after' as const, gymDays: [1], gymDaysCustom: true, reminder: { enabled: true, time: '17:30' } };
    s.getState().replaceAll({ ...emptyAppData, schedule });
    expect(onScheduleChange).toHaveBeenCalledWith(schedule);
  });
  it('8: "too heavy" never raises bodyweight reps above what was prescribed', () => {
    const { s } = ready();
    s.setState({ targets: { push_up: { weightKg: null, reps: 15, failStreak: 0 } } });
    s.getState().startSession('home');
    s.getState().dispatchSession({ type: 'addExercise', exerciseId: 'push_up' });
    const log = s.getState().active!.exercises[0];
    s.getState().dispatchSession({ type: 'updateSet', logId: log.id, setId: log.sets[0].id, patch: { reps: 8 } });
    s.getState().lowerExerciseTarget('push_up');
    expect(s.getState().active!.exercises[0].sets[0].reps).toBe(8);
  });
});

describe('body logs and check-ins', () => {
  const ready = () => {
    const s = createAppStore(memoryStorage());
    s.getState().completeOnboarding({ ...profile, build: 'muscle' });
    s.setState({ targets: { bench_press: { weightKg: 60, reps: 10, failStreak: 0 }, push_up: { weightKg: null, reps: 10, failStreak: 0 } } });
    return s;
  };
  it('a weight log updates profile weight', () => {
    const s = ready();
    s.getState().addBodyLog({ at: 1, weightKg: 82.5 });
    expect(s.getState().profile!.weightKg).toBe(82.5);
    expect(s.getState().bodyLogs[0]).toMatchObject({ at: 1, weightKg: 82.5 });
  });
  it('"too easy" raises targets', () => {
    const s = ready();
    s.getState().submitCheckIn({ feel: 'easy', energy: 4, sleep: 4 }, { weightKg: 84 }, 5);
    expect(s.getState().targets.bench_press.weightKg).toBe(62.5);
    expect(s.getState().targets.push_up.reps).toBe(11);
    expect(s.getState().bodyLogs[0]).toMatchObject({ at: 5, weightKg: 84, checkIn: { feel: 'easy' } });
  });
  it('"too hard" lowers targets', () => {
    const s = ready();
    s.getState().submitCheckIn({ feel: 'hard', energy: 2, sleep: 3 }, {}, 5);
    expect(s.getState().targets.bench_press.weightKg).toBe(55);
  });
  it('skipping stores a skip and changes nothing', () => {
    const s = ready();
    const before = s.getState().targets;
    s.getState().submitCheckIn('skip', {}, 5);
    expect(s.getState().targets).toEqual(before);
    expect(s.getState().bodyLogs[0].checkIn).toEqual({ skipped: true });
  });
  it('deletes a log and sets the check-in period', () => {
    const s = ready();
    s.getState().addBodyLog({ at: 1, weightKg: 80 });
    s.getState().deleteBodyLog(s.getState().bodyLogs[0].id);
    s.getState().setCheckInDays(14);
    expect(s.getState().bodyLogs).toHaveLength(0);
    expect(s.getState().settings.checkInDays).toBe(14);
  });
});

describe('facts', () => {
  it('new data gets a random per-phone seed', () => {
    const a = createAppStore(memoryStorage()).getState().facts.seed;
    const b = createAppStore(memoryStorage()).getState().facts.seed;
    expect(typeof a).toBe('number');
    expect(a === b && a === createAppStore(memoryStorage()).getState().facts.seed).toBe(false);
  });
  it('taking a fact remembers it as seen', () => {
    const s = createAppStore(memoryStorage());
    const f = s.getState().takeFact(['quads']);
    expect(f?.tags).toContain('quads');
    expect(s.getState().facts.seen).toContain(f!.id);
  });
  it('fact of the day is stable within a day', () => {
    const s = createAppStore(memoryStorage());
    expect(s.getState().todayFact('2026-11-26').id).toBe(s.getState().todayFact('2026-11-26').id);
  });
});

it('remembers when a backup was exported', () => {
  const s = createAppStore(memoryStorage());
  s.getState().markBackedUp(1234);
  expect(s.getState().settings.lastBackupAt).toBe(1234);
});
