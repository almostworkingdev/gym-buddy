import type { Gym } from './types';

type LatLng = { lat: number; lng: number };
const R = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in metres (haversine). */
export function distanceM(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function nearestGym(pos: LatLng | null, gyms: Gym[], maxM = 200): Gym | null {
  if (!pos) return null;
  let best: Gym | null = null;
  let bestD = Infinity;
  for (const g of gyms) {
    if (!g.location) continue;
    const d = distanceM(pos, g.location);
    if (d <= maxM && d < bestD) { best = g; bestD = d; }
  }
  return best;
}
