import { View } from 'react-native';
import type { Intensity } from '@/domain/types';
import { Card, Text, useTheme } from '@/ui';

export const INTENSITIES: { id: Intensity; name: string; blurb: string }[] = [
  { id: 'easy', name: 'Easy', blurb: 'Fewer sets, lighter weights. A good day to just show up.' },
  { id: 'medium', name: 'Medium', blurb: 'Your normal working day.' },
  { id: 'hard', name: 'Hard', blurb: 'An extra set on everything at full weight.' },
  { id: 'buildup', name: 'Build-up', blurb: 'Starts easy, gets a bit harder as you go' },
];

export function IntensityPicker({ onPick, onFreestyle, dayName }: { onPick: (i: Intensity) => void; onFreestyle: () => void; dayName?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(3) }}>
      {dayName ? <Text muted>Up next in your routine: <Text style={{ fontFamily: t.font.bodyBold }}>{dayName}</Text></Text> : null}
      {INTENSITIES.map((i) => (
        <Card key={i.id} onPress={() => onPick(i.id)} accessibilityLabel={`${i.name}. ${i.blurb}`} highlight={i.id === 'buildup'}>
          <Text variant="h2">{i.name}</Text>
          <Text muted>{i.blurb}</Text>
        </Card>
      ))}
      <Card onPress={onFreestyle} accessibilityLabel="Blank workout (freestyle)">
        <Text variant="h2">Blank workout</Text>
        <Text muted>Skip the plan and pick exercises yourself.</Text>
      </Card>
    </View>
  );
}
