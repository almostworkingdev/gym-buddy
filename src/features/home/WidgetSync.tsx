import { useEffect } from 'react';

import { widgetProps } from '@/domain/widget';
import { syncWidget } from '@/services/widget';
import { appData } from '@/state/store';
import { useAppStore } from '@/state/useAppStore';
import { useToday } from '@/ui/useToday';
import { useBurnedToday } from '@/features/food/useBurnedToday';

/** Keeps the Android home screen widget in step with today's food and training. Renders nothing. */
export function WidgetSync() {
  const today = useToday();
  const profile = useAppStore((s) => s.profile);
  const food = useAppStore((s) => s.food);
  const sessions = useAppStore((s) => s.sessions);
  const schedule = useAppStore((s) => s.schedule);
  const routine = useAppStore((s) => s.routine);
  const burned = useBurnedToday(today).kcal; // same burn Home shows (Health Connect if connected)
  useEffect(() => {
    syncWidget(widgetProps(appData(useAppStore.getState()), today, burned));
  }, [today, profile, food, sessions, schedule, routine, burned]);
  return null;
}
