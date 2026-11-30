import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import type { Session } from '@/domain/types';
import { Platform, View } from 'react-native';

import { BUILDS } from '@/domain/body';
import { prescribeSession } from '@/domain/prescription';
import { backupDue, checkInDue, lowEnergy } from '@/domain/progress';
import { factOfDay } from '@/domain/facts/engine';
import { dayTotals } from '@/domain/food';
import { foodTargets } from '@/domain/nutrition';
import { useToday } from '@/ui/useToday';
import { nextRoutineDay, weekdayIndex } from '@/domain/schedule';
import { HOME_GYM } from '@/domain/catalog';
import { preferredGymId } from '../schedule/preferredGym';
import { countsTowardWeek, summarizeSession, trainingMs } from '@/domain/session';
import { useAppStore } from '@/state/useAppStore';
import { clock, greeting, minutes, shortDate, unitsFor } from '@/ui/format';
import { Button, Card, ProgressRing, Screen, SectionHeader, StatTile, Text, useTheme } from '@/ui';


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
  const food = useAppStore((s) => s.food);
  const today = useToday();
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

  return (
    <Screen title={`${greeting(now)}${name ? `, ${name}` : ''}`} subtitle={now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}>
      {active ? (
        <Card highlight onPress={() => router.push(active.firstSetAt ? '/workout/active' : '/workout/setup')} accessibilityLabel="Resume workout">
          <Text variant="label" color={t.color.primary}>Workout in progress</Text>
          <LiveClock session={active} />
          <Text muted>{active.exercises.length} exercise{active.exercises.length === 1 ? '' : 's'} · tap to jump back in</Text>
        </Card>
      ) : (
        <Card raised>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(4) }}>
            <ProgressRing progress={stats.thisWeek / WEEK_TARGET} label={`${stats.thisWeek}/${WEEK_TARGET}`} sub="this week" />
            <View style={{ flex: 1, gap: t.space(1) }}>
              <Text variant="h2">{stats.thisWeek >= WEEK_TARGET ? 'Week smashed. 🔥' : stats.thisWeek === 0 ? 'Let’s get the week going.' : 'Keep the streak alive.'}</Text>
              {profile ? <Text variant="caption" muted>Training for: {BUILDS[profile.build].name}</Text> : null}
            </View>
          </View>
          {schedule && upNext && !isGymDay ? (
            <>
              <Text muted>Rest day — recovery is where muscle actually grows.</Text>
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
        </Card>
      )}
      {checkInDue(bodyLogs, sessions, checkInDays, nowMs) ? (
        <Card onPress={() => router.push('/check-in')} accessibilityLabel="Open weekly check-in">
          <Text variant="label" color={t.color.accent}>Due</Text>
          <Text variant="h2">Weekly check-in</Text>
          <Text muted>Weight, how it felt, energy and sleep. Takes two minutes.</Text>
        </Card>
      ) : null}
      {lowEnergy(bodyLogs) && !active ? <Text variant="caption" muted>Low energy lately — an Easy day still counts. 💤</Text> : null}
      {Platform.OS === 'web' && backupDue(lastBackupAt, sessions.length, nowMs) ? (
        <Card onPress={() => router.push('/profile')} accessibilityLabel="Back up your data">
          <Text variant="label" color={t.color.warning}>Monthly reminder</Text>
          <Text variant="h2">Back up your data</Text>
          <Text muted>On iPhone your training lives in the browser, which can be cleared. Export a backup file in Profile.</Text>
        </Card>
      ) : null}
      {!schedule ? (
        <Card onPress={() => router.push('/schedule')} accessibilityLabel="Plan your week">
          <Text variant="label" color={t.color.accent}>New</Text>
          <Text variant="h2">Plan your week</Text>
          <Text muted>Tell Gym Buddy your work days and it’ll pick your gym days and build your routine.</Text>
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', gap: t.space(3) }}>
        <StatTile label="Workouts" value={String(sessions.length)} delta="all time" />
        <StatTile label="This week" value={u.volume(stats.volume)} delta="lifted" tone="primary" />
      </View>

      {profile ? (() => {
        const goal = foodTargets(profile, schedule?.gymDays.length ?? 3, food.targets, today).protein;
        const got = dayTotals(food.entries, today).protein;
        return (
          <Card onPress={() => router.push('/food')} accessibilityLabel={`Protein today: ${got} of ${goal} grams. Open food`}>
            <Text variant="label" muted>Protein today</Text>
            <Text variant="h2">{got} / {goal} g</Text>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: t.color.surfaceRaised }}>
              <View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, (got / goal) * 100)}%`, backgroundColor: t.color.primary }} />
            </View>
          </Card>
        );
      })() : null}

      <Card>
        <Text variant="label" color={t.color.accent}>Did you know?</Text>
        <Text>{fact.text}</Text>
      </Card>

      {last && lastSum ? (
        <>
          <SectionHeader title="Last workout" action={<Button label="History" variant="ghost" onPress={() => router.push('/history')} />} />
          <Card onPress={() => router.push('/history')} accessibilityLabel="Open history">
            <Text variant="h2">{shortDate(last.finishedAt ?? last.openedAt)}</Text>
            <Text muted>{minutes(lastSum.trainingMs)} · {u.volume(lastSum.volumeKg)} · {lastSum.setsDone} set{lastSum.setsDone === 1 ? '' : 's'}{lastSum.prs.length ? ` · 🏆 ${lastSum.prs.length} PR` : ''}</Text>
          </Card>
        </>
      ) : null}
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
