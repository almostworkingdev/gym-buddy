import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { parseDecimal } from '@/domain/units';
import { useTheme } from '../ThemeProvider';
import { PressableScale } from './Pressable';
import { Text } from './Text';

type Props = {
  value: number | null;
  onChange: (v: number | null) => void;
  step: number;
  unit?: string;
  accessibilityLabel: string;
  compact?: boolean;
  /** No steppers: a big underlined number you tap to type (the workout set rows). */
  bare?: boolean;
};

const fmt = (v: number | null) => (v === null ? '' : String(Math.round(v * 100) / 100));

export function NumberField({ value, onChange, step, unit, accessibilityLabel, compact, bare }: Props) {
  const t = useTheme();
  const [text, setText] = useState(fmt(value));
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    // Value changed from outside (stepper, unit switch): show it, unless it's what the user is typing.
    setSeen(value);
    const typed = parseDecimal(text);
    const same = typed !== null && value !== null && Math.abs(typed - value) < 1e-6;
    if (!same && typed !== value) setText(fmt(value));
  }
  const bump = (dir: 1 | -1) => onChange(Math.max(0, Math.round(((value ?? 0) + dir * step) * 100) / 100));
  const size = compact ? 44 : 48;
  const stepper = (dir: 1 | -1) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${dir > 0 ? 'Increase' : 'Decrease'} ${accessibilityLabel}`}
      onPress={() => bump(dir)}
      hitSlop={4}
      style={[styles.step, { width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: t.color.border }]}
    >
      <Text variant="h2" color={t.color.text}>{dir > 0 ? '+' : '−'}</Text>
    </PressableScale>
  );
  if (bare) {
    return (
      <View style={[styles.bare, { borderBottomColor: t.color.text }]}>
        <TextInput
          accessibilityLabel={accessibilityLabel}
          value={text}
          onChangeText={(s) => { setText(s); onChange(parseDecimal(s)); }}
          keyboardType="decimal-pad"
          selectTextOnFocus
          onBlur={() => { if (parseDecimal(text) === null && value !== null) setText(fmt(value)); }}
          placeholder="–"
          placeholderTextColor={t.color.textMuted}
          style={[t.type.number, styles.bareInput, { color: t.color.text, fontVariant: ['tabular-nums'] }, { outlineStyle: 'none' } as object]}
        />
        {unit ? <Text variant="caption" muted>{unit}</Text> : null}
      </View>
    );
  }
  return (
    <View style={styles.row}>
      {stepper(-1)}
      <View style={[styles.inputWrap, { minHeight: size, borderColor: t.color.border, borderRadius: t.radius.sm }]}>
        <TextInput
          accessibilityLabel={accessibilityLabel}
          value={text}
          onChangeText={(s) => { setText(s); onChange(parseDecimal(s)); }}
          keyboardType="decimal-pad"
          selectTextOnFocus
          onBlur={() => { if (parseDecimal(text) === null && value !== null) setText(fmt(value)); }}
          placeholder="–"
          placeholderTextColor={t.color.textMuted}
          style={[t.type.h2, styles.input, { color: t.color.text, fontVariant: ['tabular-nums'] }, { outlineStyle: 'none' } as object]}
        />
        {unit && !compact ? <Text variant="caption" muted>{unit}</Text> : null}
      </View>
      {stepper(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  step: { alignItems: 'center', justifyContent: 'center' },
  inputWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, paddingHorizontal: 4 },
  input: { flex: 1, textAlign: 'center', minWidth: 28, paddingVertical: 0, paddingHorizontal: 0 },
  bare: { flexDirection: 'row', alignItems: 'baseline', gap: 4, borderBottomWidth: 2, minHeight: 52, paddingBottom: 2 },
  bareInput: { flexShrink: 1, minWidth: 36, paddingVertical: 0, paddingHorizontal: 0 },
});
