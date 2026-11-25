import { Pressable, View } from 'react-native';
import type { Exercise } from '@/domain/types';
import { Button, Card, Text, useTheme } from '@/ui';

type Props = {
  exercise: Exercise;
  options: Exercise[];
  canMoveLater: boolean;
  onSwap: (id: string) => void;
  onLater: () => void;
  onWait: () => void;
  onClose: () => void;
};

export function MachineTakenSheet({ exercise, options, canMoveLater, onSwap, onLater, onWait, onClose }: Props) {
  const t = useTheme();
  return (
    <Card raised>
      <Text variant="label" color={t.color.accent}>Machine taken</Text>
      <Text variant="h2">Someone’s on the {exercise.name.toLowerCase()} kit?</Text>
      {options.length > 0 ? (
        <View style={{ gap: t.space(2) }}>
          <Text variant="caption" muted>Swap for something that works the same muscles:</Text>
          {options.map((o) => (
            <Pressable key={o.id} accessibilityRole="button" accessibilityLabel={`Swap: ${o.name}`} onPress={() => onSwap(o.id)}
              style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: t.space(3), borderRadius: t.radius.sm, backgroundColor: t.color.surface, borderWidth: 1, borderColor: t.color.border }}>
              <Text>{o.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : <Text variant="caption" muted>No alternative here with this gym’s kit.</Text>}
      {canMoveLater ? <Button label="Do something else first" variant="secondary" onPress={onLater} accessibilityHint="Moves this exercise after the next one" /> : null}
      <Button label="Wait for it" variant="secondary" onPress={onWait} accessibilityHint="Pauses the workout clock" />
      <Button label="Close" variant="ghost" onPress={onClose} />
    </Card>
  );
}
