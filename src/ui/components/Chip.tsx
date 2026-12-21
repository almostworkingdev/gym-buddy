import { Pressable } from 'react-native';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

export function Chip({ label, selected, onPress, accessibilityLabel }: { label: string; selected?: boolean; onPress?: () => void; accessibilityLabel?: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'checkbox' : 'text'}
      accessibilityState={{ checked: !!selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      hitSlop={4}
      style={{
        minHeight: 40, paddingHorizontal: t.space(4), justifyContent: 'center', borderRadius: t.radius.pill,
        backgroundColor: selected ? t.color.text : 'transparent',
        borderWidth: 1, borderColor: selected ? t.color.text : t.color.border,
      }}
    >
      <Text variant="caption" style={{ fontFamily: t.font.bodyBold }} color={selected ? t.color.bg : t.color.text}>
        {selected ? '✓ ' : ''}{label}
      </Text>
    </Pressable>
  );
}
