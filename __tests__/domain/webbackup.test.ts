import { backupDue } from '@/domain/progress';

const DAY = 86_400_000;
it('reminds web users to back up monthly once they have data', () => {
  expect(backupDue(undefined, 0, 1000)).toBe(false);          // nothing to back up yet
  expect(backupDue(undefined, 3, 1000)).toBe(true);           // never backed up
  expect(backupDue(1000, 3, 1000 + 29 * DAY)).toBe(false);
  expect(backupDue(1000, 3, 1000 + 30 * DAY)).toBe(true);
});
