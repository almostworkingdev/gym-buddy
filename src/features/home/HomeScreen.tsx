import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import type { Session } from '@/domain/types';
import { Platform, View } from 'react-native';

import { BUILDS } from '@/domain/body';
import { prescribeSession } from '@/domain/prescription';
import { backupDue, checkInDue, lowEnergy } from '@/domain/progress';
import { factOfDay } from '@/domain/facts/engine';
import { useToday } from '@/ui/useToday';
import { FoodRings } from './FoodRings';
import { UpdateBanner } from './UpdateBanner';
import { WhatsNewCard } from './WhatsNewCard';
import { GoalCard } from '@/features/goals/GoalCard';
import { Celebration } from '@/features/goals/Celebration';
import { useGoalRefresh } from '@/features/goals/useGoalRefresh';
import { nextRoutineDay, weekdayIndex } from '@/domain/schedule';
import { HOME_GYM } from '@/domain/catalog';
import { preferredGymId } from '../schedule/preferredGym';
import { countsTowardWeek, trainingMs } from '@/domain/session';
import { useAppStore } from '@/state/useAppStore';
import { clock, greeting } from '@/ui/format';
import { Button, ListRow, Screen, Text, useTheme } from '@/ui';


function startOfWeek(d: Date): number {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Monday = 0
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - day);
  return x.getTime();
}

export function HomeScreen() {
  const t = useTheme();
  const profile = useAppStore((s) => s.profile);
  const sessions = useAppStore((s) => s.sessions);
  const active = useAppStore((s) => s.active);
  const schedule = useAppStore((s) => s.schedule);
  const routine = useAppStore((s) => s.routine);
  const gyms = useAppStore((s) => s.gyms);
  const targets = useAppStore((s) => s.targets);
  const training = useAppStore((s) => s.training);
  const custom = useAppStore((s) => s.customExercises);
  const bodyLogs = useAppStore((s) => s.bodyLogs);
  const checkInDays = useAppStore((s) => s.settings.checkInDays ?? 7);
  const facts = useAppStore((s) => s.facts);
  const lastBackupAt = useAppStore((s) => s.settings.lastBackupAt);
  const todayFact = useAppStore((s) => s.todayFact);
  const today = useToday();
  useGoalRefresh();
  const [nowMs] = useState(() => Date.now());
  const now = new Date(nowMs);
  const dayKey = now.toDateString();
  const fact = factOfDay(facts, dayKey).fact;
  useEffect(() => { todayFact(dayKey); }, [todayFact, dayKey]);   // remember it so it doesn't repeat

  const weekStart = startOfWeek(new Date(dayKey));
  const thisWeek = sessions.filter((s) => (s.finishedAt ?? 0) >= weekStart && countsTowardWeek(s));
  const stats = { thisWeek: thisWeek.length };
  const WEEK_TARGET = schedule?.gymDays.length || 3;
  const isGymDay = !!schedule?.gymDays.includes(weekdayIndex(now));
  const upNext = routine ? nextRoutineDay(routine) : null;
  const gymId = preferredGymId({ sessions, gyms });
  const preview = upNext && profile ? prescribeSession({ day: upNext, gym: gyms.find((g) => g.id === gymId) ?? HOME_GYM, profile, intensity: 'medium', targets, training, custom }) : null;
  const name = profile?.name ?? '';

  const todo = [
    checkInDue(bodyLogs, sessions, checkInDays, nowMs)
      ? <ListRow key="c" title="Weekly check-in" detail="Weight, how training felt, energy and sleep. About 2 minutes." onPress={() => router.push('/check-in')} accessibilityLabel="Open weekly check-in" />
      : null,
    Platform.OS === 'web' && backupDue(lastBackupAt, sessions.length, nowMs)
      ? <ListRow key="b" title="Back up your data" detail="On iPhone your data lives in the browser, which can be cleared. Export a file in Settings." onPress={() => router.push('/settings')} accessibilityLabel="Back up your data" />
      : null,
    !schedule
      ? <ListRow key="w" title="Plan your week" detail="Add your work days and Gym Buddy picks your gym days and routine." onPress={() => router.push('/schedule')} accessibilityLabel="Plan your week" />
      : null,
  ].filter(Boolean);

  const hr = <View style={{ height: 1, backgroundColor: t.color.border }} />;
  const todayName = upNext?.name ?? 'Workout';

  return (
    <Screen>
      <Text muted accessibilityLabel={`${stats.thisWeek} of ${WEEK_TARGET} workouts this week`}>
        {greeting(now)}{name ? `, ${name}` : ''} · {stats.thisWeek} of {WEEK_TARGET} this week{profile ? ` · ${BUILDS[profile.build].name}` : ''}
      </Text>
      {active ? (
        <View style={{ gap: t.space(3) }}>
          <Text variant="caption" muted>Workout in progress · {active.exercises.length} exercise{active.exercises.length === 1 ? '' : 's'}</Text>
          <LiveClock session={active} />
          <Button label="Resume workout" size="lg" onPress={() => router.push(active.firstSetAt ? '/workout/active' : '/workout/setup')} />
        </View>
      ) : schedule && upNext && !isGymDay ? (
        <View style={{ gap: t.space(3) }}>
          <Text variant="display" accessibilityRole="header">Rest day</Text>
          <Text muted>Recovery is when you get stronger, but train if you feel like it.</Text>
          <Button label="Train anyway" variant="secondary" size="lg" onPress={() => router.push('/workout/setup')} />
        </View>
      ) : (
        <View style={{ gap: t.space(3) }}>
          <View style={{ gap: t.space(1) }}>
            {preview ? <Text variant="caption" muted>Today · {preview.exercises.length} exercises · about {training.targetMinutes} min</Text> : null}
            <Text variant="display" accessibilityRole="header">{todayName}</Text>
          </View>
          <Button label="Start workout" size="lg" onPress={() => router.push('/workout/setup')} />
        </View>
      )}
      {lowEnergy(bodyLogs) ? <Text variant="caption" muted>Energy has been low lately. An Easy session still counts.</Text> : null}

      <UpdateBanner />
      <WhatsNewCard />
      <Celebration />
      <FoodRings today={today} />
      {hr}
      <GoalCard now={today.getTime()} />
      {todo.length ? <>{hr}{todo[0]}</> : null}

      <View style={{ gap: t.space(1), paddingTop: t.space(4) }}>
        <Text variant="caption" muted>Did you know</Text>
        <Text variant="caption" muted>{fact.text}</Text>
      </View>
    </Screen>
  );
}

/** Only this ticks every second, so Home doesn't re-plan the workout preview each tick. */
function LiveClock({ session }: { session: Session }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <Text variant="display" style={{ fontVariant: ['tabular-nums'] }}>{clock(trainingMs(session, now))}</Text>;
}
