import { View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

/** A labelled group: label above, any control(s) below. */
export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(2) }}>
      <Text variant="label" muted>{label}</Text>
      {children}
      {hint ? <Text variant="caption" muted>{hint}</Text> : null}
    </View>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}
