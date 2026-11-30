import { router } from 'expo-router';
import { View } from 'react-native';

import { CHALLENGES } from '@/domain/challenges';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Text, useTheme } from '@/ui';
import { milestoneHeadline } from './goalText';

/** Shows new milestones / finished challenges with a Share button. */
export function Celebration() {
  const t = useTheme();
  const wins = useAppStore((s) => s.celebrate);
  const goal = useAppStore((s) => s.goal);
  if (!wins || !goal) return null;
  const m = wins.milestones.at(-1);
  const c = wins.completed[0];
  const headline = m ? milestoneHeadline(goal, m) : c ? `Challenge done: ${CHALLENGES[c].title}` : '';
  if (!headline) return null;
  return (
    <Card highlight>
      <Text variant="h2">🎉 {headline}</Text>
      <View style={{ flexDirection: 'row', gap: t.space(2) }}>
        <View style={{ flex: 1 }}><Button label="Nice" variant="ghost" onPress={() => useAppStore.getState().dismissCelebrate()} /></View>
        <View style={{ flex: 1 }}><Button label="Share" onPress={() => {
          useAppStore.getState().dismissCelebrate();
          router.push({ pathname: '/share', params: m ? { kind: 'milestone', value: String(m) } : { kind: 'challenge', value: c! } });
        }} /></View>
      </View>
    </Card>
  );
}
