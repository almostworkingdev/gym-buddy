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
  // Primary is a white pill; nothing here is orange (orange is kept for done/progress only).
  const bg = { primary: t.color.text, secondary: 'transparent', ghost: 'transparent', danger: 'transparent' }[variant];
  const fg = { primary: t.color.bg, secondary: t.color.text, ghost: t.color.textMuted, danger: t.color.danger }[variant];
  const outlined = variant === 'secondary' || variant === 'danger';
  const minHeight = size === 'lg' ? 56 : 48;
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
        { minHeight, backgroundColor: bg, borderRadius: t.radius.pill, borderWidth: outlined ? 1 : 0, borderColor: t.color.border, paddingHorizontal: t.space(size === 'lg' ? 6 : 4), opacity: disabled ? 0.45 : 1 },
      ])}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={styles.row}>
          {icon}
          <Text variant="label" color={fg} style={{ fontSize: size === 'lg' ? 17 : 15 }}>{label}</Text>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
