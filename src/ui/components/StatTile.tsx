import { View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

export function StatTile({ label, value, delta, tone = 'accent' }: { label: string; value: string; delta?: string; tone?: 'accent' | 'primary' | 'success' }) {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}${delta ? `, ${delta}` : ''}`}
      style={{ flex: 1, backgroundColor: t.color.surface, borderRadius: t.radius.md, padding: t.space(3), gap: t.space(1), borderWidth: 1, borderColor: t.color.border }}
    >
      <Text variant="label" muted numberOfLines={1}>{label}</Text>
      <Text variant="number" color={t.color[tone]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {delta ? <Text variant="caption" muted>{delta}</Text> : null}
    </View>
  );
}
