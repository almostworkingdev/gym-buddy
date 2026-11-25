import { View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

export function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: t.space(3) }}>
      <Text variant="label" muted accessibilityRole="header">{title}</Text>
      {action}
    </View>
  );
}
