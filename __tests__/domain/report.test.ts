import { reportBody, shortError } from '@/domain/report';

it('report has the app/phone details and the last error, nothing else', () => {
  const body = reportBody({ version: '1.8.0', versionCode: 17, os: 'Android 14', model: 'Galaxy A15', lastError: { at: Date.UTC(2026, 11, 20, 9, 30), message: 'TypeError: x is undefined', stack: ['at Home (index.js:1:2)'] } });
  expect(body).toContain('Gym Buddy 1.8.0 (17)');
  expect(body).toContain('Android 14 · Galaxy A15');
  expect(body).toContain('TypeError: x is undefined');
  expect(body).toContain('at Home (index.js:1:2)');
  expect(body.indexOf('What happened')).toBeLessThan(body.indexOf('Gym Buddy 1.8.0'));
});

it('no error → says so', () => {
  expect(reportBody({ version: '1.8.0', versionCode: 17, os: 'Android 14', model: null, lastError: null })).toContain('No error recorded');
});

it('shortError keeps the message and a few stack lines, trimmed', () => {
  const e = new Error('boom ' + 'x'.repeat(500));
  e.stack = 'Error: boom\n' + Array.from({ length: 20 }, (_, i) => `    at f${i} (file.js:${i}:1)`).join('\n');
  const s = shortError(e, 5);
  expect(s.message.length).toBeLessThanOrEqual(300);
  expect(s.stack).toHaveLength(5);
  expect(s.stack[0]).toBe('at f0 (file.js:0:1)');
});
