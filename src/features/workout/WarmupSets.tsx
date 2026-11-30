import { useState } from 'react';
import { View } from 'react-native';

import { warmupSets } from '@/domain/warmup';
import type { Units } from '@/domain/types';
import { unitsFor } from '@/ui/format';
import { Chip, Text, useTheme } from '@/ui';

/** Ramp-up sets shown before the first heavy lift. Ticks are just for you — they aren't logged as work. */
export function WarmupSets({ workingKg, units }: { workingKg: number | null; units: Units }) {
  const t = useTheme();
  const u = unitsFor(units);
  const sets = warmupSets(workingKg);
  const [done, setDone] = useState<number[]>([]);
  if (!sets.length) return null;
  return (
    <View style={{ gap: t.space(1.5), paddingVertical: t.space(1) }}>
      <Text variant="label" muted>Warm-up sets first (not counted)</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {sets.map((s, i) => (
          <Chip key={i} label={`${u.weightText(s.weightKg)} × ${s.reps}`} selected={done.includes(i)}
            accessibilityLabel={`Warm-up set ${i + 1}: ${u.weightText(s.weightKg)} × ${s.reps}`}
            onPress={() => setDone(done.includes(i) ? done.filter((x) => x !== i) : [...done, i])} />
        ))}
      </View>
      <Text variant="caption" muted>Easy reps, short rests. You should finish these feeling warm, not tired.</Text>
    </View>
  );
}
