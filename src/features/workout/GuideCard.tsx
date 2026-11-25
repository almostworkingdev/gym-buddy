import { View } from 'react-native';
import { guideFor } from '@/domain/guides';
import type { Exercise } from '@/domain/types';
import { Figure, Text, useTheme } from '@/ui';

const MUSCLE: Record<string, string> = { quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', core: 'Core', cardio: 'Heart & lungs' };

export function GuideCard({ exercise }: { exercise: Exercise }) {
  const t = useTheme();
  const g = guideFor(exercise);
  const list = (items: string[], mark: string, color: string) => items.map((s) => (
    <View key={s} style={{ flexDirection: 'row', gap: t.space(2) }}>
      <Text color={color} style={{ fontFamily: t.font.bodyBold }}>{mark}</Text>
      <Text style={{ flex: 1 }}>{s}</Text>
    </View>
  ));
  return (
    <View style={{ gap: t.space(2) }}>
      <Figure poses={g.poses} props={g.props} label={`${exercise.name}: ${g.cues.join('. ')}`} />
      {exercise.muscles.length ? <Text variant="caption" muted>Works: {exercise.muscles.map((m) => MUSCLE[m]).join(' · ')}</Text> : null}
      <Text>{g.setup}</Text>
      <Text variant="label" color={t.color.success}>Do</Text>
      {list(g.cues, '✓', t.color.success)}
      {g.mistakes.length ? <><Text variant="label" color={t.color.warning}>Avoid</Text>{list(g.mistakes, '✗', t.color.warning)}</> : null}
      <Text variant="caption" color={t.color.danger}>Stop if: {g.stopIf}</Text>
    </View>
  );
}
