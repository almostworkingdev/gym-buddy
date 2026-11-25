import { withDefaults } from '@/domain/migrate';
import { backupFileName, parseBackup, serializeBackup } from '@/domain/backup';
import { emptyAppData, type AppData } from '@/domain/types';

const fixture: AppData = {
  ...emptyAppData,
  profile: { name: 'Jordan', dob: '1999-01-01', sex: 'male', heightCm: 180, weightKg: 80, experience: 'beginner', injuries: ['knee'], build: 'muscle', measuringEnabled: true },
  settings: { units: 'imperial', theme: 'light' },
  gyms: [
    { id: 'g1', name: 'Zone Fitness Blue Route', equipment: ['dumbbells', 'bench'], isHome: false, location: { lat: -34.06, lng: 18.46 } },
    { id: 'g2', name: 'Zone Fitness Wynberg Mall', equipment: [], isHome: false },
  ],
  sessions: [1, 2, 3].map((i) => ({
    id: `s${i}`, gymId: 'g1', openedAt: i, firstSetAt: i + 1, pauses: [{ start: i + 2, end: i + 3 }], finishedAt: i + 10,
    exercises: [{ id: `l${i}`, exerciseId: 'bench_press', sets: [{ id: `x${i}`, weightKg: 60, reps: 8, durationSec: null, distanceKm: null, level: null, done: true, completedAt: i + 5 }] }],
  })),
  active: { id: 'a', gymId: 'g2', openedAt: 100, pauses: [], exercises: [] },
  customExercises: [{ id: 'c1', name: 'Sled push', kind: 'strength', muscles: ['quads'], equipment: [], avoidWith: [], alternatives: [], howTo: [], custom: true }],
};

it('round-trips a full data set', () => {
  const r = parseBackup(serializeBackup(fixture, new Date('2026-11-25T10:00:00Z')));
  expect(r).toEqual({ ok: true, data: withDefaults(fixture) });
});
it('rejects broken JSON', () => expect(parseBackup('{')).toEqual({ ok: false, reason: 'not_json' }));
it('rejects other files', () => expect(parseBackup('{"hello":1}')).toEqual({ ok: false, reason: 'not_gym_buddy' }));
it('rejects newer versions', () => {
  const t = JSON.stringify({ kind: 'gym-buddy-backup', version: 2, exportedAt: '', data: {} });
  expect(parseBackup(t)).toEqual({ ok: false, reason: 'newer_version' });
});
it('rejects malformed data', () => {
  const t = JSON.stringify({ kind: 'gym-buddy-backup', version: 1, exportedAt: '', data: { ...fixture, sessions: 'x' } });
  expect(parseBackup(t)).toEqual({ ok: false, reason: 'invalid' });
});
it('rejects a set with a string weight', () => {
  const bad = JSON.parse(JSON.stringify(fixture));
  bad.sessions[0].exercises[0].sets[0].weightKg = '60';
  const t = JSON.stringify({ kind: 'gym-buddy-backup', version: 1, exportedAt: '', data: bad });
  expect(parseBackup(t)).toEqual({ ok: false, reason: 'invalid' });
});
it('names the file by date', () =>
  expect(backupFileName(new Date('2026-11-25T12:00:00'))).toBe('gymbuddy-backup-2026-11-25.json'));

describe('plan-2 compatibility', () => {
  const v1Text = JSON.stringify({ kind: 'gym-buddy-backup', version: 1, exportedAt: '', data: (({ schedule, routine, targets, training, ...rest }) => rest)(fixture) });
  it('restores a v1.0.0 backup with defaults', () => {
    const r = parseBackup(v1Text);
    expect(r.ok && r.data.training).toEqual({ targetMinutes: 60, recent: [] });
    expect(r.ok && r.data.sessions).toEqual(fixture.sessions);
  });
  it('round-trips schedule, routine and targets', () => {
    const full = {
      ...fixture,
      schedule: { days: Array.from({ length: 7 }, () => ({ type: 'home' as const, start: '08:00', end: '17:00', commuteMin: 0 })), trainPref: 'after' as const, gymDays: [1, 3, 5], gymDaysCustom: false, reminder: { enabled: true, time: '17:30' } },
      routine: { days: [{ id: 'd1', name: 'Full body A', slots: [{ slot: 'h_push', exerciseId: 'bench_press' }], finisherMin: 0 }], nextIndex: 0, basis: { build: 'muscle' as const, experience: 'beginner' as const, daysPerWeek: 3 } },
      targets: { bench_press: { weightKg: 60, reps: 10, failStreak: 0 } },
      training: { targetMinutes: 50, recent: [{ ratio: 1, wantedMore: false }] },
    };
    expect(parseBackup(serializeBackup(full, new Date()))).toEqual({ ok: true, data: withDefaults(full) });
  });
  it('rejects a malformed schedule', () => {
    const t = JSON.stringify({ kind: 'gym-buddy-backup', version: 1, exportedAt: '', data: { ...fixture, schedule: { days: 'x' } } });
    expect(parseBackup(t)).toEqual({ ok: false, reason: 'invalid' });
  });
});
