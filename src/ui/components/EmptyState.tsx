import { View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

export function EmptyState({ emoji, title, body, action }: { emoji?: string; title: string; body: string; action?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View accessibilityRole="summary" style={{ alignItems: 'center', padding: t.space(8), gap: t.space(2) }}>
      {emoji ? <Text style={{ fontSize: 44, lineHeight: 52 }}>{emoji}</Text> : null}
      <Text variant="h2" style={{ textAlign: 'center' }}>{title}</Text>
      <Text muted style={{ textAlign: 'center' }}>{body}</Text>
      {action ? <View style={{ marginTop: t.space(3), alignSelf: 'stretch' }}>{action}</View> : null}
    </View>
  );
}
