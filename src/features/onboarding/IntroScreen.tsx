import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { WHATS_NEW } from '@/content/whatsNew';
import { useAppStore } from '@/state/useAppStore';
import { Button, Screen, Text, useTheme } from '@/ui';

const CARDS = [
  { title: 'Your plan is ready', body: 'Your routine, gym days and daily protein target are set from what you told us. Change any of it in Profile.' },
  ...(Platform.OS === 'android' ? [{ title: 'Add the widget', body: 'See protein left and today’s workout without opening the app: long-press your home screen, tap Widgets, then Gym Buddy.' }] : []),
  { title: 'It keeps getting better', body: Platform.OS === 'android' ? 'When there’s a new version, Home shows “Update”. Tap it and Android installs it. Your data stays.' : 'New features appear when you reopen the app. Your data stays on this device.' },
];

/** Shown once, right after setup. */
export function IntroScreen() {
  const t = useTheme();
  const [i, setI] = useState(0);
  const done = () => { useAppStore.getState().setSeenWhatsNew(WHATS_NEW.version); router.replace('/'); };
  const card = CARDS[i];
  const last = i === CARDS.length - 1;
  return (
    <Screen title={card.title} subtitle={`${i + 1} of ${CARDS.length}`}
      footer={<View style={{ flexDirection: 'row', gap: t.space(3) }}>
        <View style={{ flex: 1 }}><Button label="Skip" variant="ghost" onPress={done} /></View>
        <View style={{ flex: 2 }}><Button label={last ? 'Start' : 'Next'} onPress={last ? done : () => setI(i + 1)} /></View>
      </View>}>
      <Text>{card.body}</Text>
    </Screen>
  );
}
