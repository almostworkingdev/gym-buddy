import { Pressable, View } from 'react-native';
import type { Exercise, SetLog, Units } from '@/domain/types';
import { unitsFor } from '@/ui/format';
import { NumberField, Text, useTheme } from '@/ui';

type Props = {
  index: number;
  set: SetLog;
  kind: Exercise['kind'];
  units: Units;
  onChange: (patch: Partial<SetLog>) => void;
  onToggle: () => void;
  onRemove: () => void;
};

export function SetHeader({ kind, units }: { kind: Exercise['kind']; units: Units }) {
  const t = useTheme();
  const u = unitsFor(units);
  const cols = kind === 'cardio'
    ? [['min', 1], [u.distance, 1]] as const
    : kind === 'strength' ? [[u.weight, 1.2], ['reps', 1]] as const : [['reps', 1]] as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(2) }} importantForAccessibility="no-hide-descendants">
      <Text variant="label" muted style={{ width: 24, textAlign: 'center' }}>#</Text>
      {cols.map(([label, flex]) => <Text key={label} variant="label" muted style={{ flex, textAlign: 'center' }}>{label}</Text>)}
      <View style={{ width: 48 }} />
    </View>
  );
}

export function SetRow({ index, set, kind, units, onChange, onToggle, onRemove }: Props) {
  const t = useTheme();
  const u = unitsFor(units);
  const fields = kind === 'cardio' ? (
    <>
      <View style={{ flex: 1 }}>
        <NumberField compact value={set.durationSec === null ? null : set.durationSec / 60} onChange={(v) => onChange({ durationSec: v === null ? null : Math.round(v * 60) })} step={1} unit="min" accessibilityLabel={`Set ${index + 1} minutes`} />
      </View>
      <View style={{ flex: 1 }}>
        <NumberField compact value={u.toDistance(set.distanceKm)} onChange={(v) => onChange({ distanceKm: u.fromDistance(v) })} step={0.5} unit={u.distance} accessibilityLabel={`Set ${index + 1} distance`} />
      </View>
    </>
  ) : (
    <>
      {kind === 'strength' ? (
        <View style={{ flex: 1.2 }}>
          <NumberField compact value={u.toWeight(set.weightKg)} onChange={(v) => onChange({ weightKg: u.fromWeight(v) })} step={u.weightStep} unit={u.weight} accessibilityLabel={`Set ${index + 1} weight`} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <NumberField compact value={set.reps} onChange={(v) => onChange({ reps: v === null ? null : Math.round(v) })} step={1} unit="reps" accessibilityLabel={`Set ${index + 1} reps`} />
      </View>
    </>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(2), opacity: set.done ? 0.75 : 1 }}>
      <Pressable accessibilityLabel={`Set ${index + 1}`} accessibilityHint="Long-press to remove this set" onLongPress={onRemove} hitSlop={6}
        accessibilityActions={[{ name: 'remove', label: 'Remove set' }]}
        onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === 'remove') onRemove(); }}
        style={{ width: 24, alignItems: 'center' }}>
        <Text variant="h2" muted style={{ fontSize: 15 }}>{index + 1}</Text>
      </Pressable>
      {fields}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={set.done ? `Undo set ${index + 1}` : `Mark set ${index + 1} done`}
        onPress={onToggle}
        style={{
          width: 48, height: 48, borderRadius: t.radius.md, alignItems: 'center', justifyContent: 'center',
          backgroundColor: set.done ? t.color.success : t.color.surfaceRaised, borderWidth: 1, borderColor: set.done ? t.color.success : t.color.border,
        }}
      >
        <Text variant="h2" color={set.done ? t.color.onPrimary : t.color.textMuted}>✓</Text>
      </Pressable>
    </View>
  );
}
