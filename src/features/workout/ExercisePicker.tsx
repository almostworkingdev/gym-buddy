import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import type { Exercise, Muscle } from '@/domain/types';
import { Chip, ChipRow, Text, useTheme } from '@/ui';

const MUSCLES: { id: Muscle; label: string }[] = [
  { id: 'chest', label: 'Chest' }, { id: 'back', label: 'Back' }, { id: 'shoulders', label: 'Shoulders' },
  { id: 'biceps', label: 'Biceps' }, { id: 'triceps', label: 'Triceps' }, { id: 'quads', label: 'Quads' },
  { id: 'hamstrings', label: 'Hamstrings' }, { id: 'glutes', label: 'Glutes' }, { id: 'calves', label: 'Calves' },
  { id: 'core', label: 'Core' }, { id: 'cardio', label: 'Cardio' },
];

export function ExercisePicker({ exercises, onPick }: { exercises: Exercise[]; onPick: (e: Exercise) => void }) {
  const t = useTheme();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const list = useMemo(
    () => exercises.filter((e) => (!muscle || e.muscles.includes(muscle)) && e.name.toLowerCase().includes(q.trim().toLowerCase())),
    [exercises, muscle, q],
  );
  return (
    <View style={{ gap: t.space(3) }}>
      <TextInput
        accessibilityLabel="Search exercises" placeholder="Search exercises" placeholderTextColor={t.color.textMuted}
        value={q} onChangeText={setQ}
        style={[t.type.body, { color: t.color.text, backgroundColor: t.color.surface, borderRadius: t.radius.md, borderWidth: 1, borderColor: t.color.border, minHeight: 48, paddingHorizontal: t.space(4) }]}
      />
      <ChipRow>
        {MUSCLES.map((m) => <Chip key={m.id} label={m.label} selected={muscle === m.id} onPress={() => setMuscle(muscle === m.id ? null : m.id)} />)}
      </ChipRow>
      <View style={{ borderRadius: t.radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: t.color.border }}>
        {list.length === 0 ? (
          <Text muted style={{ padding: t.space(4) }}>No matches here. Try another muscle, or create your own below.</Text>
        ) : list.map((e, i) => (
          <Pressable
            key={e.id} accessibilityRole="button" accessibilityLabel={e.name} onPress={() => onPick(e)}
            style={({ pressed }) => ({
              minHeight: 60, paddingHorizontal: t.space(4), paddingVertical: t.space(3), justifyContent: 'center',
              backgroundColor: pressed ? t.color.surfaceRaised : t.color.surface,
              borderTopWidth: i === 0 ? 0 : 1, borderColor: t.color.border,
            })}
          >
            <Text variant="h2" style={{ fontSize: 16 }}>{e.name}</Text>
            <Text variant="caption" muted>
              {e.muscles.filter((m) => m !== 'cardio').map((m) => MUSCLES.find((x) => x.id === m)?.label).filter(Boolean).join(' · ') || 'Cardio'}
              {e.custom ? ' · Custom' : ''}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
