import { Text as RNText, type TextProps } from 'react-native';
import { useTheme } from '../ThemeProvider';
import type { Theme } from '../theme';

type Variant = keyof Theme['type'];
export function Text({ variant = 'body', muted, color, style, ...rest }: TextProps & { variant?: Variant; muted?: boolean; color?: string }) {
  const t = useTheme();
  return <RNText {...rest} style={[t.type[variant], { color: color ?? (muted ? t.color.textMuted : t.color.text) }, style]} />;
}
