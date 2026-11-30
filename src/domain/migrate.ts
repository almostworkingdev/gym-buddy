import { emptyAppData, type AppData } from './types';

/** Each phone gets its own fact order. */
export const newSeed = () => Math.floor(Math.random() * 2 ** 31);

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
    facts: d.facts ?? { seed: newSeed(), seen: [] },
    food: d.food ?? { entries: [], foods: [], recipes: [] },
    goal: d.goal ?? null,
    challenges: d.challenges ?? { week: '', ids: [], done: {}, total: 0, stepDays: [] },
    settings: { ...emptyAppData.settings, ...d.settings, checkInDays: d.settings?.checkInDays ?? 7 },
  };
}
