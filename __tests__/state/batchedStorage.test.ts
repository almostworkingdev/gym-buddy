import { batchedStorage } from '@/state/batchedStorage';

const base = () => {
  const data = new Map<string, string>();
  return { data, writes: [] as string[], getItem: (k: string) => data.get(k) ?? null, setItem(k: string, v: string) { this.writes.push(v); data.set(k, v); }, removeItem: (k: string) => void data.delete(k) };
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('many quick saves become one write of the latest value', () => {
  const b = base();
  const s = batchedStorage(b, 400);
  s.setItem('k', '1'); s.setItem('k', '2'); s.setItem('k', '3');
  expect(b.writes).toEqual([]);
  expect(s.getItem('k')).toBe('3'); // reads see the unsaved value
  jest.advanceTimersByTime(400);
  expect(b.writes).toEqual(['3']);
});

it('flush writes straight away (app going to the background)', () => {
  const b = base();
  const s = batchedStorage(b, 400);
  s.setItem('k', 'a');
  s.flush();
  expect(b.writes).toEqual(['a']);
  jest.advanceTimersByTime(1000);
  expect(b.writes).toEqual(['a']); // not written twice
});

it('remove cancels a pending write', () => {
  const b = base();
  const s = batchedStorage(b, 400);
  s.setItem('k', 'a');
  s.removeItem('k');
  jest.advanceTimersByTime(1000);
  expect(b.writes).toEqual([]);
  expect(s.getItem('k')).toBeNull();
});
