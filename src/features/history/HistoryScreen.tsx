import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { router } from 'expo-router';

import { getExercise } from '@/domain/catalog';
import { summarizeSession } from '@/domain/session';
import { useAppStore } from '@/state/useAppStore';
import { minutes, shortDate, unitsFor } from '@/ui/format';
import { Button, Card, EmptyState, Screen, Text, useTheme } from '@/ui';
import { useAllGyms } from '../workout/useGymContext';

export function HistoryScreen() {
  const t = useTheme();
  const sessions = useAppStore((s) => s.sessions);
  const custom = useAppStore((s) => s.customExercises);
  const units = useAppStore((s) => s.settings.units);
  const deleteSession = useAppStore((s) => s.deleteSession);
  const gyms = useAllGyms();
  const [open, setOpen] = useState<string | null>(null);
  const u = unitsFor(units);

  if (sessions.length === 0) {
    return (
      <Screen title="History" right={<Button label="Close" variant="ghost" onPress={() => router.back()} />}>
        <EmptyState icon="stats-chart-outline" title="No workouts yet" body="Every workout you finish lands here, with your sets, volume and PRs." action={<Button label="Start a workout" onPress={() => router.push('/workout/setup')} />} />
      </Screen>
    );
  }

  const remove = (id: string) => {
    const go = () => deleteSession(id);
    if (Platform.OS === 'web') { if (globalThis.confirm?.('Delete this workout?') ?? true) go(); return; }
    Alert.alert('Delete this workout?', 'This can’t be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: go }]);
  };

  return (
    <Screen title="History" right={<Button label="Close" variant="ghost" onPress={() => router.back()} />} subtitle={`${sessions.length} workout${sessions.length === 1 ? '' : 's'}`}>
      {sessions.map((s, i) => {
        const sum = summarizeSession(s, sessions.slice(i + 1), s.finishedAt ?? s.openedAt);
        const isOpen = open === s.id;
        const date = shortDate(s.finishedAt ?? s.openedAt);
        return (
          <Card key={s.id} onPress={() => setOpen(isOpen ? null : s.id)} accessibilityLabel={`Workout on ${date}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text variant="h2">{date}</Text>
                <Text variant="caption" muted>{gyms.find((g) => g.id === s.gymId)?.name ?? 'Gym'}</Text>
              </View>
              {sum.prs.length > 0 ? <Text variant="label" color={t.color.primary}>{sum.prs.length} new best{sum.prs.length === 1 ? '' : 's'}</Text> : null}
            </View>
            <View style={{ flexDirection: 'row', gap: t.space(5) }}>
              <Stat label="Time" value={minutes(sum.trainingMs)} />
              <Stat label="Volume" value={u.volume(sum.volumeKg)} />
              <Stat label="Sets" value={String(sum.setsDone)} />
            </View>
            {isOpen ? (
              <View style={{ gap: t.space(2), marginTop: t.space(2) }}>
                {s.exercises.map((l) => {
                  const ex = getExercise(l.exerciseId, custom);
                  const done = l.sets.filter((x) => x.done);
                  return (
                    <View key={l.id}>
                      <Text style={{ fontFamily: t.font.bodyBold }}>{ex?.name ?? 'Exercise'}</Text>
                      <Text variant="caption" muted>
                        {done.length === 0 ? 'No sets ticked' : done.map((x) =>
                          ex?.kind === 'cardio' ? `${Math.round((x.durationSec ?? 0) / 60)} min` : `${x.weightKg !== null ? `${u.weightText(x.weightKg)} × ` : ''}${x.reps ?? '–'}`,
                        ).join('  ·  ')}
                      </Text>
                    </View>
                  );
                })}
                <Button label="Delete workout" variant="danger" onPress={() => remove(s.id)} />
              </View>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text variant="caption" muted>{label}</Text>
      <Text style={{ fontVariant: ['tabular-nums'] }}>{value}</Text>
    </View>
  );
}
