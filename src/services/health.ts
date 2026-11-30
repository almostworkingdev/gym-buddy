import { aggregateRecord, getGrantedPermissions, getSdkStatus, initialize, requestPermission, SdkAvailabilityStatus } from 'react-native-health-connect';

/** Health Connect (Android): read-only steps and active calories for today. Nothing is stored or sent. */
const PERMS = [
  { accessType: 'read', recordType: 'ActiveCaloriesBurned' },
  { accessType: 'read', recordType: 'Steps' },
] as const;

export async function healthAvailable(): Promise<boolean> {
  try { return (await getSdkStatus()) === SdkAvailabilityStatus.SDK_AVAILABLE; } catch { return false; }
}

export async function connectHealth(): Promise<boolean> {
  try {
    if (!(await healthAvailable()) || !(await initialize())) return false;
    const granted = await requestPermission([...PERMS]);
    return PERMS.every((p) => granted.some((g) => g.recordType === p.recordType && g.accessType === 'read'));
  } catch { return false; }
}

export async function todayHealth(): Promise<{ activeKcal: number; steps: number } | null> {
  try {
    if (!(await initialize())) return null;
    const granted = await getGrantedPermissions();
    if (!granted.some((g) => g.recordType === 'ActiveCaloriesBurned')) return null;
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const timeRangeFilter = { operator: 'between' as const, startTime: start.toISOString(), endTime: new Date().toISOString() };
    const kcal = await aggregateRecord({ recordType: 'ActiveCaloriesBurned', timeRangeFilter });
    const steps = granted.some((g) => g.recordType === 'Steps') ? await aggregateRecord({ recordType: 'Steps', timeRangeFilter }) : null;
    return { activeKcal: kcal.ACTIVE_CALORIES_TOTAL.inKilocalories ?? 0, steps: steps?.COUNT_TOTAL ?? 0 };
  } catch { return null; }
}
