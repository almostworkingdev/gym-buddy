import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { CHALLENGES } from '@/domain/challenges';
import { currentValues, goalProgress, stayStatus } from '@/domain/goals';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Screen, SectionHeader, Text, useTheme } from '@/ui';
import { Celebration } from './Celebration';
import { ProgressBar } from './GoalCard';
import { goalName, PART_LABEL, partValue } from './goalText';
import { useGoalRefresh } from './useGoalRefresh';

export function GoalScreen() {
  const t = useTheme();
  useGoalRefresh();
  const [now] = useState(() => Date.now());
  const goal = useAppStore((s) => s.goal);
  const profile = useAppStore((s) => s.profile);
  const logs = useAppStore((s) => s.bodyLogs);
  const sessions = useAppStore((s) => s.sessions);
  const ch = useAppStore((s) => s.challenges);
  if (!goal || !profile) return <Screen title="Your goal"><Text muted>Setting up your goal…</Text></Screen>;

  const cur = currentValues(profile, logs, sessions, now);
  const p = goalProgress(goal, cur, profile.measuringEnabled);
  const stay = goal.mode === 'stay';
  return (
    <Screen title="Your goal" subtitle={goalName(goal)}>
      <Celebration />
      <Card raised>
        {stay ? (
          <>
            <Text variant="h2">Staying fit · {goal.stayWeeks ?? 0} week{goal.stayWeeks === 1 ? "" : "s"} in range</Text>
            <Text muted>{stayStatus(goal, cur).inRange ? 'You’re holding what you reached.' : 'Drifting a little from what you reached. This week’s challenges will help.'}</Text>
          </>
        ) : p.pct === null ? (
          <Text>Add a measurement to track this. Your goal uses body fat, which needs your waist and neck{profile.sex === 'female' ? ' and hips' : ''}.</Text>
        ) : (
          <>
            <Text variant="h2">{p.pct}% to {goalName(goal)}</Text>
            <ProgressBar pct={p.pct} />
          </>
        )}
        {p.pct === 99 && p.parts.some((x) => x.pct === null) ? <Text muted>Add a waist and neck measurement (Body check) to finish this goal.</Text> : null}
        {p.guardBroken ? <Text>Body fat is above {goal.guard!.max}%. A short lean-out first will make building easier.</Text> : null}
      </Card>

      <Card>
        {goal.parts.map((part, i) => (
          <View key={part.key} accessible style={{ flexDirection: 'row', justifyContent: 'space-between' }} accessibilityLabel={`${PART_LABEL[part.key]}: now ${partValue(part.key, p.parts[i].value)}, ${stay ? 'holding' : 'target'} ${partValue(part.key, part.target)}`}>
            <Text>{PART_LABEL[part.key]}</Text>
            <Text muted>{partValue(part.key, p.parts[i].value)} → {partValue(part.key, part.target)}</Text>
          </View>
        ))}
        <Text variant="caption" muted>Estimates. Body numbers update when you log a measurement; lifts when you train.</Text>
      </Card>
      <Button label="Body check" variant="secondary" onPress={() => router.push('/body-check')} />

      <SectionHeader title="This week’s challenges" />
      {ch.ids.map((id) => (
        <Card key={id}>
          <View accessible accessibilityLabel={`Challenge: ${CHALLENGES[id].title}${ch.done[id] ? ', done' : ''}`} style={{ flexDirection: 'row', gap: t.space(2), alignItems: 'center' }}>
            <Ionicons name={ch.done[id] ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={ch.done[id] ? t.color.success : t.color.textMuted} />
            <Text style={{ flex: 1 }}>{CHALLENGES[id].title}</Text>
          </View>
        </Card>
      ))}
      <Text muted>{ch.total} challenge{ch.total === 1 ? '' : 's'} completed all time.</Text>

      <Button label="Set a new goal" variant="ghost" onPress={() => useAppStore.getState().resetGoal(Date.now())} />
    </Screen>
  );
}
