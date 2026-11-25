import { distanceM, nearestGym } from '@/domain/geo';
import type { Gym } from '@/domain/types';

const blueRoute = { lat: -34.0645, lng: 18.4580 };
const gym = (id: string, location?: { lat: number; lng: number }): Gym => ({ id, name: id, equipment: [], isHome: false, location });

it('measures ~150 m', () => {
  const d = distanceM(blueRoute, { lat: -34.0645, lng: 18.45963 });
  expect(d).toBeGreaterThan(140);
  expect(d).toBeLessThan(160);
});
it('finds a gym within 200 m', () => {
  expect(nearestGym({ lat: -34.0645, lng: 18.45963 }, [gym('a', blueRoute)])?.id).toBe('a');
});
it('ignores gyms further than 200 m or without a location', () => {
  expect(nearestGym({ lat: -34.0645, lng: 18.4613 }, [gym('a', blueRoute), gym('b')])).toBeNull();
});
it('picks the closest of several', () => {
  const near = gym('near', { lat: -34.0646, lng: 18.4581 });
  expect(nearestGym(blueRoute, [gym('far', { lat: -34.0655, lng: 18.4590 }), near])?.id).toBe('near');
});
