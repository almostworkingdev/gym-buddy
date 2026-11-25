import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { getExercise } from '@/domain/catalog';
import { summarizeSession } from '@/domain/session';
import { useAppStore } from '@/state/useAppStore';
import { buzz } from '@/services/haptics';
import { minutes, unitsFor } from '@/ui/format';
import { Button, Card, Screen, StatTile, Text, useTheme } from '@/ui';

const effort = (f: number) => (f >= 1 ? 'hard' : f >= 0.9 ? 'medium-hard' : 'medium');

export function SummaryScreen() {
  const t = useTheme();
  const sessions = useAppStore((s) => s.sessions);
  const custom = useAppStore((s) => s.customExercises);
  const name = useAppStore((s) => s.profile?.name);
  const u = unitsFor(useAppStore((s) => s.settings.units));
  const s = sessions[0];
  const sum = s ? summarizeSession(s, sessions.slice(1), s.finishedAt ?? s.openedAt) : null;
  const hasPr = !!sum && sum.prs.length > 0;
  useEffect(() => { if (hasPr) buzz('pr'); }, [hasPr]);

  if (!s || !sum) return <Screen title="Workout saved"><Button label="Home" onPress={() => router.replace('/')} /></Screen>;
  const prText = (p: (typeof sum.prs)[number]) => {
    const ex = getExercise(p.exerciseId, custom)?.name ?? 'Exercise';
    if (p.kind === 'weight') return `${ex}: heaviest ever — ${u.weightText(p.value)}`;
    if (p.kind === 'e1rm') return `${ex}: strongest set ever (est. 1-rep max ${u.weightText(p.value)})`;
    if (p.kind === 'distance') return `${ex}: furthest ever — ${u.toDistance(p.value)?.toFixed(1)} ${u.distance}`;
    return `${ex}: longest ever — ${Math.round(p.value / 60)} min`;
  };
  return (
    <Screen
      title={`Done${name ? `, ${name}` : ''}! 💪`}
      subtitle="Workout complete"
      footer={<Button label="Back to home" size="lg" onPress={() => router.replace('/')} />}
    >
      <Text muted>{minutes(sum.trainingMs)} training · {minutes(sum.setupAndPauseMs)} setup & pauses</Text>
      <View style={{ flexDirection: 'row', gap: t.space(3) }}>
        <StatTile label="Lifted" value={u.volume(sum.volumeKg)} tone="primary" />
        <StatTile label="Sets" value={String(sum.setsDone)} />
      </View>
      {s.plan?.reached ? (
        <Card highlight>
          <Text variant="label" color={t.color.primary}>Build-up</Text>
          <Text variant="h2">
            You started on easy ({Math.round(s.plan.reached.startFactor * 100)}%) and finished at {effort(s.plan.reached.endFactor)} effort ({Math.round(s.plan.reached.endFactor * 100)}%) 🔥
          </Text>
          <Text muted>That’s more than a normal working day. Told you you had it in you.</Text>
        </Card>
      ) : null}
      {hasPr ? (
        <Card highlight>
          <Text variant="label" color={t.color.primary}>🏆 New personal records</Text>
          {sum.prs.map((p, i) => <Text key={i}>{prText(p)}</Text>)}
        </Card>
      ) : (
        <Card><Text muted>Every session counts. Show up again and the records will come.</Text></Card>
      )}
      <Card>
        <Text variant="label" muted>What you did</Text>
        {s.exercises.map((l) => {
          const ex = getExercise(l.exerciseId, custom);
          const done = l.sets.filter((x) => x.done);
          if (!ex || done.length === 0) return null;
          const best = ex.kind === 'cardio'
            ? `${Math.round(done.reduce((a, x) => a + (x.durationSec ?? 0), 0) / 60)} min`
            : `${done.length} set${done.length === 1 ? '' : 's'}${ex.kind === 'strength' ? ` · top ${u.weightText(Math.max(...done.map((x) => x.weightKg ?? 0)))}` : ''}`;
          return (
            <View key={l.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ flex: 1 }}>{ex.name}</Text>
              <Text muted>{best}</Text>
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}
