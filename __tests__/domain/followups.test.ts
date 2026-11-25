import { parseBackup, serializeBackup } from '@/domain/backup';
import { countsTowardWeek, createSession, reduceSession } from '@/domain/session';
import { emptyAppData } from '@/domain/types';
import { unitsFor } from '@/ui/format';

const wrap = (data: unknown, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ kind: 'gym-buddy-backup', exportedAt: '', version: 1, ...extra, data });

it('rejects backups naming unknown equipment', () => {
  const data = { ...emptyAppData, gyms: [{ id: 'g', name: 'X', equipment: ['hover_board'], isHome: false }] };
  expect(parseBackup(wrap(data))).toEqual({ ok: false, reason: 'invalid' });
});
it('treats a missing version as damaged, not newer', () => {
  const t = JSON.stringify({ kind: 'gym-buddy-backup', exportedAt: '', data: emptyAppData });
  expect(parseBackup(t)).toEqual({ ok: false, reason: 'invalid' });
});
it('still accepts a normal backup', () => {
  expect(parseBackup(serializeBackup(emptyAppData, new Date())).ok).toBe(true);
});
it('empty workouts do not count toward the week', () => {
  let s = createSession('g', 0);
  expect(countsTowardWeek(s)).toBe(false);
  s = reduceSession(s, { type: 'addExercise', exerciseId: 'push_up' });
  s = reduceSession(s, { type: 'toggleSetDone', logId: s.exercises[0].id, setId: s.exercises[0].sets[0].id, now: 1 });
  expect(countsTowardWeek(s)).toBe(true);
});
it('picking the first exercise restarts the setup clock', () => {
  let s = createSession('g', 0);
  s = reduceSession(s, { type: 'addExercise', exerciseId: 'push_up', now: 86_400_000 });
  expect(s.openedAt).toBe(86_400_000);
  s = reduceSession(s, { type: 'addExercise', exerciseId: 'plank', now: 90_000_000 });
  expect(s.openedAt).toBe(86_400_000);
});
it('shows weights to two decimals when needed', () => {
  expect(unitsFor('metric').weightText(61.25)).toBe('61.25 kg');
  expect(unitsFor('metric').weightText(60)).toBe('60 kg');
});
