import { aggregateGroupByPeriod, aggregateRecord, getGrantedPermissions, getSdkStatus, initialize, requestPermission, SdkAvailabilityStatus } from 'react-native-health-connect';

/** Health Connect (Android): read-only steps and active calories for today. Nothing is stored or sent. */
const pad = (n: number) => String(n).padStart(2, '0');
const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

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

/** Today's active calories and steps, plus the days this past week with 7,000+ steps (YYYY-MM-DD). */
export async function todayHealth(): Promise<{ activeKcal: number; steps: number; stepDays: string[]; canSteps: boolean } | null> {
  try {
    if (!(await initialize())) return null;
    const granted = await getGrantedPermissions();
    // Each permission counts on its own: someone may allow Steps but not calories, or the other way round.
    const canKcal = granted.some((g) => g.recordType === 'ActiveCaloriesBurned');
    const canSteps = granted.some((g) => g.recordType === 'Steps');
    if (!canKcal && !canSteps) return null;
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const timeRangeFilter = { operator: 'between' as const, startTime: start.toISOString(), endTime: new Date().toISOString() };
    const kcal = canKcal ? await aggregateRecord({ recordType: 'ActiveCaloriesBurned', timeRangeFilter }) : null;
    const steps = canSteps ? await aggregateRecord({ recordType: 'Steps', timeRangeFilter }) : null;
    let stepDays: string[] = [];
    if (steps) {
      const weekAgo = new Date(start); weekAgo.setDate(weekAgo.getDate() - 7);
      const days = await aggregateGroupByPeriod({ recordType: 'Steps', timeRangeFilter: { operator: 'between', startTime: weekAgo.toISOString(), endTime: new Date().toISOString() }, timeRangeSlicer: { period: 'DAYS', length: 1 } });
      stepDays = days.filter((d) => d.result.COUNT_TOTAL >= 7000).map((d) => localDay(new Date(d.startTime)));
    }
    return { activeKcal: kcal?.ACTIVE_CALORIES_TOTAL.inKilocalories ?? 0, steps: steps?.COUNT_TOTAL ?? 0, stepDays, canSteps };
  } catch { return null; }
}
