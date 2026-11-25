import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BUILDS } from '@/domain/body';
import { summarizeSession, trainingMs } from '@/domain/session';
import { useAppStore } from '@/state/useAppStore';
import { clock, greeting, minutes, shortDate, unitsFor } from '@/ui/format';
import { Button, Card, ProgressRing, Screen, SectionHeader, StatTile, Text, useTheme } from '@/ui';

const WEEK_TARGET = 3; // Plan 2 replaces this with the planned gym days.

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
  const u = unitsFor(units);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const now = new Date(nowMs);
  const dayKey = now.toDateString();

  const weekStart = startOfWeek(new Date(dayKey));
  const thisWeek = sessions.filter((s) => (s.finishedAt ?? 0) >= weekStart);
  const stats = {
    thisWeek: thisWeek.length,
    volume: thisWeek.reduce((a, s) => a + summarizeSession(s, [], s.finishedAt ?? 0).volumeKg, 0),
  };
  const last = sessions[0];
  const lastSum = last ? summarizeSession(last, sessions.slice(1), last.finishedAt ?? 0) : null;
  const name = profile?.name ?? '';

  return (
    <Screen title={`${greeting(now)}${name ? `, ${name}` : ''}`} subtitle={now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}>
      {active ? (
        <Card highlight onPress={() => router.push(active.firstSetAt ? '/workout/active' : '/workout/setup')} accessibilityLabel="Resume workout">
          <Text variant="label" color={t.color.primary}>Workout in progress</Text>
          <Text variant="h1" style={{ fontVariant: ['tabular-nums'] }}>{clock(trainingMs(active, nowMs))}</Text>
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
          <Button label="Start workout" size="lg" onPress={() => router.push('/workout/setup')} />
        </Card>
      )}

      <View style={{ flexDirection: 'row', gap: t.space(3) }}>
        <StatTile label="Workouts" value={String(sessions.length)} delta="all time" />
        <StatTile label="This week" value={u.volume(stats.volume)} delta="lifted" tone="primary" />
      </View>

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
