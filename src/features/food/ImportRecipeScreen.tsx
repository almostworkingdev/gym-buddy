import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { captionToDraft, fetchTikTokCaption, parseCaption } from '@/domain/caption';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Screen, Text, TextField } from '@/ui';

const ERRORS: Record<string, string> = {
  'not-tiktok': 'That doesn’t look like a TikTok link.',
  'fetch-failed': 'Couldn’t read that video (private, removed, or no internet). Paste the caption below instead.',
};

export function ImportRecipeScreen() {
  const p = useLocalSearchParams<{ link?: string; caption?: string; auto?: string }>();
  const [link, setLink] = useState(p.link ?? '');
  const [caption, setCaption] = useState(p.caption ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const web = Platform.OS === 'web';

  const go = (text: string) => {
    const d = captionToDraft(parseCaption(text), useAppStore.getState().food.foods);
    router.replace({ pathname: '/recipes/edit', params: {
      name: d.name, link: link.trim(), caption: text,
      ingredients: JSON.stringify(d.ingredients), steps: JSON.stringify(d.steps), unmatched: JSON.stringify(d.unmatched),
    } });
  };
  const read = async () => {
    setError('');
    if (caption.trim()) return go(caption);
    setBusy(true);
    try {
      const r = await fetchTikTokCaption(link, fetch);
      go(r.caption);
    } catch (e) {
      setError(ERRORS[(e as Error).message] ?? ERRORS['fetch-failed']);
    } finally {
      setBusy(false);
    }
  };

  // Shared from another app: read straight away, once.
  const autoRan = useRef(false);
  useEffect(() => {
    if (p.auto && !autoRan.current) { autoRan.current = true; void read(); }
  });

  return (
    <Screen title="Import recipe" subtitle="From TikTok">
      <Text muted>
        {web ? 'Paste the video’s caption' : 'Paste the video link (Share → Copy link)'} and Gym Buddy pulls out the ingredients and amounts.
        You check them before saving. Only the caption text and link are kept — never the video.
      </Text>
      {!web ? <TextField label="TikTok link" value={link} onChangeText={setLink} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://www.tiktok.com/…" /> : null}
      <TextField label={web ? 'Caption' : 'Or paste the caption'} value={caption} onChangeText={setCaption} multiline placeholder="200g chicken breast, 1 cup rice…" />
      {!web && caption.trim() ? <TextField label="Video link (optional)" value={link} onChangeText={setLink} autoCapitalize="none" keyboardType="url" /> : null}
      {error ? <Card><Text>{error}</Text></Card> : null}
      <Button label="Read recipe" size="lg" loading={busy} onPress={read} disabled={!caption.trim() && !link.trim()} />
      <Button label="Type it in myself" variant="ghost" onPress={() => router.replace({ pathname: '/recipes/edit', params: { link: link.trim() } })} />
    </Screen>
  );
}
