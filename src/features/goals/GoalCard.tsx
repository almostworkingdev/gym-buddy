import { router } from 'expo-router';
import { View } from 'react-native';

import { currentValues, goalProgress } from '@/domain/goals';
import { useAppStore } from '@/state/useAppStore';
import { Card, Text, useTheme } from '@/ui';
import { goalName } from './goalText';

export function ProgressBar({ pct }: { pct: number }) {
  const t = useTheme();
  return (
    <View style={{ height: 3, borderRadius: 2, backgroundColor: t.color.surfaceRaised }}>
      <View style={{ height: 8, borderRadius: 4, width: `${Math.max(0, Math.min(100, pct))}%`, backgroundColor: t.color.primary }} />
    </View>
  );
}

/** Home: how far along your goal is. */
export function GoalCard({ now }: { now: number }) {
  const goal = useAppStore((s) => s.goal);
  const profile = useAppStore((s) => s.profile);
  const logs = useAppStore((s) => s.bodyLogs);
  const sessions = useAppStore((s) => s.sessions);
  const ch = useAppStore((s) => s.challenges);
  if (!goal || !profile) return null;
  const p = goalProgress(goal, currentValues(profile, logs, sessions, now), profile.measuringEnabled);
  const done = ch.ids.filter((id) => ch.done[id]).length;
  return (
    <Card onPress={() => router.push('/goal')} accessibilityLabel="Open your goal">
      <Text variant="label" muted>Your goal</Text>
      {goal.mode === 'stay' ? (
        <Text variant="h2">Staying fit · {goal.stayWeeks ?? 0} week{goal.stayWeeks === 1 ? "" : "s"} in range</Text>
      ) : p.pct === null ? (
        <Text>{goalName(goal)}: Add a measurement to track this.</Text>
      ) : (
        <>
          <Text variant="h2">{p.pct}% to {goalName(goal)}</Text>
          <ProgressBar pct={p.pct} />
        </>
      )}
      <Text variant="caption" muted>This week’s challenges: {done} of {ch.ids.length} done</Text>
    </Card>
  );
}
