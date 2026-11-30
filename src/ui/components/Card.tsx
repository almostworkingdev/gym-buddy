import { Pressable, View, type ViewStyle } from 'react-native';
import { useTheme } from '../ThemeProvider';

type Props = { children: React.ReactNode; onPress?: () => void; raised?: boolean; style?: ViewStyle; accessibilityLabel?: string; highlight?: boolean };

export function Card({ children, onPress, raised, style, accessibilityLabel, highlight }: Props) {
  const t = useTheme();
  // Filled surface, no outline; a highlighted card gets an orange edge instead of a full border.
  const base: ViewStyle = {
    backgroundColor: raised ? t.color.surfaceRaised : t.color.surface,
    borderRadius: t.radius.lg, padding: t.space(4), gap: t.space(1.5),
    ...(highlight ? { borderLeftWidth: 3, borderLeftColor: t.color.primary } : {}),
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}
      style={({ pressed }) => [base, style, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}
