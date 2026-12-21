import { WHATS_NEW } from '@/content/whatsNew';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Text, useTheme } from '@/ui';
import { View } from 'react-native';

/** Home: what's new since the last version, shown once to people who updated. */
export function WhatsNewCard() {
  const t = useTheme();
  const seen = useAppStore((s) => s.settings.seenWhatsNew);
  if (seen === WHATS_NEW.version) return null;
  return (
    <Card highlight accessibilityLabel={`New in ${WHATS_NEW.version}`}>
      <Text variant="h2">New in {WHATS_NEW.version}</Text>
      {WHATS_NEW.items.map((i) => (
        <View key={i.title} style={{ gap: 2, paddingTop: t.space(1) }}>
          <Text variant="label">{i.title}</Text>
          <Text variant="caption" muted>{i.body}</Text>
        </View>
      ))}
      <Button label="Got it" variant="secondary" onPress={() => useAppStore.getState().setSeenWhatsNew(WHATS_NEW.version)} />
    </Card>
  );
}
