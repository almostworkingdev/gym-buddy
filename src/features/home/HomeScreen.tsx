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
import { countsTowardWeek, summarizeSession, trainingMs } from '@/domain/session';
import { useAppStore } from '@/state/useAppStore';
import { clock, greeting, minutes, shortDate, unitsFor } from '@/ui/format';
import { Button, Card, ListGroup, ListRow, Screen, SectionHeader, Text, useTheme } from '@/ui';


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
  const units = useAppStore((s) => s.settings.units);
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
  const u = unitsFor(units);
  const [nowMs] = useState(() => Date.now());
  const now = new Date(nowMs);
  const dayKey = now.toDateString();
  const fact = factOfDay(facts, dayKey).fact;
  useEffect(() => { todayFact(dayKey); }, [todayFact, dayKey]);   // remember it so it doesn't repeat

  const weekStart = startOfWeek(new Date(dayKey));
  const thisWeek = sessions.filter((s) => (s.finishedAt ?? 0) >= weekStart && countsTowardWeek(s));
  const stats = {
    thisWeek: thisWeek.length,
    volume: thisWeek.reduce((a, s) => a + summarizeSession(s, [], s.finishedAt ?? 0).volumeKg, 0),
  };
  const last = sessions[0];
  const WEEK_TARGET = schedule?.gymDays.length || 3;
  const isGymDay = !!schedule?.gymDays.includes(weekdayIndex(now));
  const upNext = routine ? nextRoutineDay(routine) : null;
  const gymId = preferredGymId({ sessions, gyms });
  const preview = upNext && profile ? prescribeSession({ day: upNext, gym: gyms.find((g) => g.id === gymId) ?? HOME_GYM, profile, intensity: 'medium', targets, training, custom }) : null;
  const lastSum = last ? summarizeSession(last, sessions.slice(1), last.finishedAt ?? 0) : null;
  const name = profile?.name ?? '';

  const todo = [
    checkInDue(bodyLogs, sessions, checkInDays, nowMs)
      ? <ListRow key="c" title="Weekly check-in" detail="Weight, how training felt, energy and sleep. About 2 minutes." onPress={() => router.push('/check-in')} accessibilityLabel="Open weekly check-in" tone="primary" />
      : null,
    Platform.OS === 'web' && backupDue(lastBackupAt, sessions.length, nowMs)
      ? <ListRow key="b" title="Back up your data" detail="On iPhone your data lives in the browser, which can be cleared. Export a file in Profile." onPress={() => router.push('/profile')} accessibilityLabel="Back up your data" />
      : null,
    !schedule
      ? <ListRow key="w" title="Plan your week" detail="Add your work days and Gym Buddy picks your gym days and routine." onPress={() => router.push('/schedule')} accessibilityLabel="Plan your week" tone="primary" />
      : null,
  ].filter(Boolean);

  return (
    <Screen title={`${greeting(now)}${name ? `, ${name}` : ''}`} subtitle={now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}>
      {active ? (
        <Card highlight onPress={() => router.push(active.firstSetAt ? '/workout/active' : '/workout/setup')} accessibilityLabel="Resume workout">
          <Text variant="label" color={t.color.primary}>Workout in progress</Text>
          <LiveClock session={active} />
          <Text muted>{active.exercises.length} exercise{active.exercises.length === 1 ? '' : 's'}. Tap to go back to it.</Text>
        </Card>
      ) : (
        <View style={{ gap: t.space(3) }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: t.space(2) }}>
            <Text variant="display" accessibilityLabel={`${stats.thisWeek} of ${WEEK_TARGET} workouts this week`}>{stats.thisWeek}<Text variant="h1" muted> / {WEEK_TARGET}</Text></Text>
            <Text muted style={{ paddingBottom: 6 }}>workouts this week{profile ? ` · ${BUILDS[profile.build].name}` : ''}</Text>
          </View>
          {schedule && upNext && !isGymDay ? (
            <>
              <Text muted>Rest day. Recovery is when you get stronger, but train if you feel like it.</Text>
              <Button label="Train anyway" variant="secondary" size="lg" onPress={() => router.push('/workout/setup')} />
            </>
          ) : (
            <>
              {upNext && preview ? (
                <Text variant="h2">Today: {upNext.name} · {preview.exercises.length} exercises · ~{training.targetMinutes} min</Text>
              ) : null}
              <Button label="Start workout" size="lg" onPress={() => router.push('/workout/setup')} />
            </>
          )}
          {lowEnergy(bodyLogs) ? <Text variant="caption" muted>Energy has been low lately. An Easy session still counts.</Text> : null}
        </View>
      )}

      <UpdateBanner />
      <WhatsNewCard />
      <Celebration />
      <FoodRings today={today} />
      <GoalCard now={today.getTime()} />

      {todo.length ? (
        <>
          <SectionHeader title="To do" />
          <ListGroup>{todo}</ListGroup>
        </>
      ) : null}

      <SectionHeader title="Training" />
      <ListGroup>
        <ListRow title="Workouts" value={`${sessions.length} total`} />
        <ListRow title="Lifted this week" value={u.volume(stats.volume)} />
        {last && lastSum ? (
          <ListRow title={`Last workout · ${shortDate(last.finishedAt ?? last.openedAt)}`}
            detail={`${minutes(lastSum.trainingMs)} · ${u.volume(lastSum.volumeKg)} · ${lastSum.setsDone} set${lastSum.setsDone === 1 ? '' : 's'}${lastSum.prs.length ? ` · ${lastSum.prs.length} new best${lastSum.prs.length === 1 ? '' : 's'}` : ''}`}
            onPress={() => router.push('/history')} accessibilityLabel="Open history" />
        ) : null}
      </ListGroup>

      <View style={{ gap: t.space(1), paddingTop: t.space(2) }}>
        <Text variant="label" muted>Did you know</Text>
        <Text>{fact.text}</Text>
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
  return <Text variant="h1" style={{ fontVariant: ['tabular-nums'] }}>{clock(trainingMs(session, now))}</Text>;
}
