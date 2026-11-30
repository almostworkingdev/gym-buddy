import { View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

export function StatTile({ label, value, delta, tone = 'accent' }: { label: string; value: string; delta?: string; tone?: 'accent' | 'primary' | 'success' }) {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}${delta ? `, ${delta}` : ''}`}
      style={{ flex: 1, backgroundColor: t.color.surface, borderRadius: t.radius.lg, padding: t.space(4), gap: t.space(1) }}
    >
      <Text variant="label" muted numberOfLines={1}>{label}</Text>
      <Text variant="number" color={t.color[tone]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {delta ? <Text variant="caption" muted>{delta}</Text> : null}
    </View>
  );
}
