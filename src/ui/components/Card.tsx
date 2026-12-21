import { Pressable, View, type ViewStyle } from 'react-native';
import { useTheme } from '../ThemeProvider';

/** `highlight` is accepted for old callers and ignored: no more orange edges. */
type Props = { children: React.ReactNode; onPress?: () => void; raised?: boolean; filled?: boolean; style?: ViewStyle; accessibilityLabel?: string; highlight?: boolean };

export function Card({ children, onPress, raised, filled, style, accessibilityLabel }: Props) {
  const t = useTheme();
  // Default is open (no box): spacing does the grouping. `filled`/`raised` give a soft surface.
  const base: ViewStyle = filled || raised
    ? { backgroundColor: raised ? t.color.surfaceRaised : t.color.surface, borderRadius: t.radius.lg, padding: t.space(4), gap: t.space(1.5) }
    : { paddingVertical: t.space(2), gap: t.space(1.5) };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}
      style={({ pressed }) => [base, style, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}
