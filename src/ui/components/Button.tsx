import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { PressableScale } from './Pressable';
import { Text } from './Text';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg';
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
  accessibilityLabel?: string;
};

export function Button({ label, onPress, variant = 'primary', size = 'md', icon, disabled, loading, accessibilityHint, accessibilityLabel }: Props) {
  const t = useTheme();
  const bg = { primary: t.color.primary, secondary: t.color.surfaceRaised, ghost: 'transparent', danger: t.color.surfaceRaised }[variant];
  const fg = { primary: t.color.onPrimary, secondary: t.color.text, ghost: t.color.primary, danger: t.color.danger }[variant];
  const minHeight = size === 'lg' ? 60 : 48;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={StyleSheet.flatten([
        styles.base,
        { minHeight, backgroundColor: bg, borderRadius: t.radius.md, paddingHorizontal: t.space(size === 'lg' ? 6 : 4), opacity: disabled ? 0.45 : 1 },
      ])}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={styles.row}>
          {icon}
          <Text variant="h2" color={fg} style={size === 'md' ? { fontSize: 16 } : undefined}>{label}</Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
