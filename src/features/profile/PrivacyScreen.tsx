import { router } from 'expo-router';
import { PRIVACY_POLICY } from '@/content/privacy';
import { Button, Screen, Text, useTheme } from '@/ui';

/** Renders the policy markdown simply: '#' headings, '- ' bullets, **bold** stripped. */
export function PrivacyScreen() {
  const t = useTheme();
  const lines = PRIVACY_POLICY.split('\n').filter((l) => l.trim() && !l.startsWith('# '));
  return (
    <Screen title="Privacy" right={<Button label="Close" variant="ghost" onPress={() => router.back()} />}>
      {lines.map((l, i) => {
        const text = l.replace(/\*\*/g, '');
        if (l.startsWith('## ')) return <Text key={i} variant="label" color={t.color.accent} style={{ marginTop: t.space(3) }} accessibilityRole="header">{text.slice(3)}</Text>;
        if (l.startsWith('- ')) return <Text key={i}>•  {text.slice(2)}</Text>;
        return <Text key={i} muted={i === 0}>{text}</Text>;
      })}
    </Screen>
  );
}
