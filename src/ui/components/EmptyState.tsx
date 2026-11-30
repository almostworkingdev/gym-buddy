import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function EmptyState({ icon, title, body, action }: { icon?: IconName; title: string; body: string; action?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View accessibilityRole="summary" style={{ alignItems: 'center', padding: t.space(8), gap: t.space(2) }}>
      {icon ? <Ionicons name={icon} size={40} color={t.color.textMuted} /> : null}
      <Text variant="h2" style={{ textAlign: 'center' }}>{title}</Text>
      <Text muted style={{ textAlign: 'center' }}>{body}</Text>
      {action ? <View style={{ marginTop: t.space(3), alignSelf: 'stretch' }}>{action}</View> : null}
    </View>
  );
}
