import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { dayBurn } from '@/domain/burn';
import { todayHealth } from '@/services/health';
import { useAppStore } from '@/state/useAppStore';

/** Calories burned today (Health Connect if connected, otherwise logged workouts) and steps when known. */
export function useBurnedToday(today: Date) {
  const sessions = useAppStore((s) => s.sessions);
  const custom = useAppStore((s) => s.customExercises);
  const weightKg = useAppStore((s) => s.profile?.weightKg ?? 0);
  const enabled = useAppStore((s) => !!s.settings.healthConnect);
  // Tagged with the day it was read, so yesterday's numbers never show after midnight.
  const [hc, setHc] = useState<{ day: string; data: { activeKcal: number; steps: number; stepDays: string[]; canSteps: boolean } | null } | null>(null);
  const dayKey = today.toDateString();
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const load = () => { void todayHealth().then((h) => { if (live) setHc({ day: new Date().toDateString(), data: h }); }); };
    load();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') load(); });
    return () => { live = false; sub.remove(); };
  }, [enabled, dayKey]);
  const health = enabled && hc?.day === dayKey ? hc.data : null;
  return { ...dayBurn(sessions, today, weightKg, custom, health), steps: health?.steps ?? null };
}
