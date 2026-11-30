import Ionicons from '@expo/vector-icons/Ionicons';
import { Children, Fragment } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

/** One surface holding several rows, split by hairlines — instead of a stack of separate cards. */
export function ListGroup({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const rows = Children.toArray(children).filter(Boolean);
  return (
    <View style={{ backgroundColor: t.color.surface, borderRadius: t.radius.lg, overflow: 'hidden' }}>
      {rows.map((r, i) => (
        <Fragment key={i}>
          {i > 0 ? <View style={{ height: 1, backgroundColor: t.color.border, marginLeft: t.space(4) }} /> : null}
          {r}
        </Fragment>
      ))}
    </View>
  );
}

type RowProps = { title: string; detail?: string; value?: string; onPress?: () => void; accessibilityLabel?: string; tone?: 'default' | 'primary' };

/** A list row: title (+ detail below), optional value on the right, chevron when it opens something. */
export function ListRow({ title, detail, value, onPress, accessibilityLabel, tone = 'default' }: RowProps) {
  const t = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(3), paddingHorizontal: t.space(4), paddingVertical: t.space(3), minHeight: 52 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label" color={tone === 'primary' ? t.color.primary : t.color.text}>{title}</Text>
        {detail ? <Text variant="caption" muted>{detail}</Text> : null}
      </View>
      {value ? <Text variant="label" muted>{value}</Text> : null}
      {onPress ? <Ionicons name="chevron-forward" size={18} color={t.color.textMuted} /> : null}
    </View>
  );
  if (!onPress) return <View accessible accessibilityLabel={accessibilityLabel ?? title}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} onPress={onPress}
      style={({ pressed }) => pressed && { backgroundColor: t.color.surfaceRaised }}>
      {body}
    </Pressable>
  );
}
