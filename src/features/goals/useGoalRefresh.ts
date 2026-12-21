import { useEffect } from 'react';
import { AppState } from 'react-native';

import { todayHealth } from '@/services/health';
import { useAppStore } from '@/state/useAppStore';

/** Re-checks goal + challenges when the screen opens and when the app comes back to the front. */
export function useGoalRefresh() {
  const health = useAppStore((s) => !!s.settings.healthConnect);
  const bodyLogs = useAppStore((s) => s.bodyLogs);
  const sessions = useAppStore((s) => s.sessions);
  const food = useAppStore((s) => s.food);
  const build = useAppStore((s) => s.profile?.build);
  useEffect(() => {
    let live = true;
    const run = () => {
      const { refreshGoals } = useAppStore.getState();
      if (!health) { refreshGoals(Date.now()); return; }
      void todayHealth().then((h) => { if (live) useAppStore.getState().refreshGoals(Date.now(), h ? { activeKcal: h.activeKcal, stepDays: h.stepDays, canSteps: h.canSteps } : undefined); });
    };
    run();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') run(); });
    return () => { live = false; sub.remove(); };
  }, [health, bodyLogs, sessions, food, build]);
}
