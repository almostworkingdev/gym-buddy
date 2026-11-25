import { emptyAppData, type AppData } from './types';

type Saved = Partial<AppData> & Pick<AppData, 'version'>;

/** Fills fields added after v1.0.0 so older saved data and backups load without loss. */
export function withDefaults(d: Saved): AppData {
  return {
    ...emptyAppData,
    ...d,
    schedule: d.schedule ?? null,
    routine: d.routine ?? null,
    targets: d.targets ?? {},
    training: d.training ?? { targetMinutes: 60, recent: [] },
    bodyLogs: d.bodyLogs ?? [],
    settings: { ...emptyAppData.settings, ...d.settings, checkInDays: d.settings?.checkInDays ?? 7 },
  };
}
