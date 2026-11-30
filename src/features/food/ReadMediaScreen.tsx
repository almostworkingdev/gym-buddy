import { clearSharedPayloads } from 'expo-sharing';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { captionToDraft, dedupeLines, parseCaption, transcriptToLines } from '@/domain/caption';
import { cancelRead, readMedia, type ReadProgress } from '@/services/recipeReader';
import { downloadModel, MODEL, modelInstalled, phoneSupport } from '@/services/speechModel';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Screen, Text } from '@/ui';
import type { SharedFile } from './shareRoute';

const LABEL: Record<ReadProgress['step'], string> = {
  image: 'Reading the screenshot', frames: 'Reading text on screen', speech: 'Listening to the video',
};
const SUPPORT_TEXT = { ok: 'Your phone should handle this well.', slow: 'Your phone may be slow at this — a minute or more per video.', unsupported: '' };

type Phase = { kind: 'ask' } | { kind: 'download'; pct: number; error?: string } | { kind: 'read'; listen: boolean };

/** Reads ingredients from shared screenshots/videos on the phone, then opens the recipe builder to review. */
export function ReadMediaScreen() {
  const { files } = useLocalSearchParams<{ files?: string }>();
  const listenSetting = useAppStore((s) => s.settings.listenVideos);
  const [list] = useState<SharedFile[]>(() => (files ? JSON.parse(files) : []));
  const [support] = useState(phoneSupport);
  const [phase, setPhase] = useState<Phase>(() => {
    const hasVideo = list.some((f) => f.kind === 'video');
    const installed = modelInstalled();
    if (!hasVideo || listenSetting === 'off' || support === 'unsupported') return { kind: 'read', listen: false };
    if (listenSetting === 'on' && installed) return { kind: 'read', listen: true };
    return { kind: 'ask' };
  });
  const [progress, setProgress] = useState<ReadProgress | null>(null);
  const [error, setError] = useState('');

  const listen = phase.kind === 'read' ? phase.listen : null;
  useEffect(() => {
    if (listen === null) return;
    let live = true;
    readMedia(list, listen, (p) => { if (live) setProgress(p); })
      .then(({ screenLines, spoken }) => {
        if (!live) return;
        const text = [...dedupeLines(screenLines), ...transcriptToLines(spoken)].join('\n');
        const d = captionToDraft(parseCaption(text), useAppStore.getState().food.foods);
        router.replace({ pathname: '/recipes/edit', params: {
          name: d.ingredients.length ? 'Recipe from video' : '', caption: '',
          ingredients: JSON.stringify(d.ingredients), steps: JSON.stringify([]), unmatched: JSON.stringify(d.unmatched),
        } });
      })
      .catch((e: Error) => { if (live) setError(e.message === 'unsupported' ? 'Reading videos works in the Android app only.' : 'Couldn’t read that file. Try a screenshot of the ingredients instead.'); })
      .finally(() => clearSharedPayloads());
    return () => { live = false; cancelRead(); };
  }, [list, listen]);

  const download = async () => {
    setPhase({ kind: 'download', pct: 0 });
    try {
      await downloadModel((f) => setPhase({ kind: 'download', pct: Math.round(f * 100) }));
      useAppStore.getState().setListenVideos('on');
      setPhase({ kind: 'read', listen: true });
    } catch {
      setPhase({ kind: 'download', pct: 0, error: 'Download failed (no internet?). You can still read the on-screen text.' });
    }
  };

  if (phase.kind !== 'read') {
    return (
      <Screen title="Listen to the video too?">
        <Card>
          <Text>Gym Buddy can turn what’s said in the video into text, so spoken amounts are found too.</Text>
          <Text muted>One-time {MODEL.mb} MB download (Wi-Fi recommended). Runs on your phone — nothing is uploaded. {SUPPORT_TEXT[support]}</Text>
        </Card>
        {phase.kind === 'download' && !phase.error ? <Text accessibilityLabel={`Downloading ${phase.pct} percent`}>Downloading… {phase.pct}%</Text> : null}
        {phase.kind === 'download' && phase.error ? <Card><Text>{phase.error}</Text></Card> : null}
        {phase.kind === 'ask' ? <Button label={`Download (${MODEL.mb} MB) and listen`} onPress={download} /> : null}
        <Button label="Just read the on-screen text" variant="secondary" onPress={() => setPhase({ kind: 'read', listen: false })} />
        {phase.kind === 'ask' ? <Button label="Don’t ask again" variant="ghost" onPress={() => { useAppStore.getState().setListenVideos('off'); setPhase({ kind: 'read', listen: false }); }} /> : null}
      </Screen>
    );
  }

  const pct = progress && progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  return (
    <Screen title="Reading recipe" subtitle="On your phone — nothing is uploaded">
      {error ? <Card><Text>{error}</Text></Card> : (
        <Card>
          <Text variant="h2">{progress ? LABEL[progress.step] : 'Starting…'}</Text>
          <Text muted accessibilityLabel={`${pct} percent`}>{pct}%</Text>
          <Text variant="caption" muted>Longer videos take a minute. Gym Buddy doesn’t keep the video.</Text>
        </Card>
      )}
      <Button label={error ? 'Back' : 'Cancel'} variant="ghost" onPress={() => { cancelRead(); router.back(); }} />
    </Screen>
  );
}
