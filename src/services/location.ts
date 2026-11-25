import * as Location from 'expo-location';
import { nearestGym } from '@/domain/geo';
import type { Gym } from '@/domain/types';

type LatLng = { lat: number; lng: number };
export interface LocationDeps {
  requestPermission(): Promise<boolean>;
  getPosition(): Promise<LatLng>;
}

export const expoLocationDeps: LocationDeps = {
  requestPermission: async () => (await Location.requestForegroundPermissionsAsync()).granted,
  getPosition: async () => {
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: p.coords.latitude, lng: p.coords.longitude };
  },
};

/** One foreground position read. Null if denied, unavailable or slower than `timeoutMs`. */
export async function currentPosition(deps: LocationDeps = expoLocationDeps, timeoutMs = 8000): Promise<LatLng | null> {
  // The permission dialog waits for the person; only the position read is timed.
  try {
    if (!(await deps.requestPermission())) return null;
  } catch {
    return null;
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), timeoutMs); });
  const read = deps.getPosition().catch(() => null);
  try {
    return await Promise.race([read, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export async function suggestGym(gyms: Gym[], deps?: LocationDeps): Promise<Gym | null> {
  return nearestGym(await currentPosition(deps), gyms);
}
