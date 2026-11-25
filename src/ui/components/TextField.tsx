import { TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

export function TextField({ label, hint, ...rest }: TextInputProps & { label: string; hint?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(1.5) }}>
      <Text variant="label" muted>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={t.color.textMuted}
        {...rest}
        style={[t.type.body, {
          color: t.color.text, backgroundColor: t.color.surface, borderColor: t.color.border, borderWidth: 1,
          borderRadius: t.radius.md, minHeight: 52, paddingHorizontal: t.space(4),
        }]}
      />
      {hint ? <Text variant="caption" muted>{hint}</Text> : null}
    </View>
  );
}
