import { useState } from 'react';
import { Platform } from 'react-native';

import { downloadModel, measureSpeed, MODEL, modelInstalled, phoneSupport, removeModel } from '@/services/speechModel';
import { useAppStore } from '@/state/useAppStore';
import { Button, Field, Text } from '@/ui';

/** Settings → Food: the optional speech model for reading recipe videos. Android only. */
export function SpeechModelSetting() {
  const [installed, setInstalled] = useState(modelInstalled);
  const [support] = useState(phoneSupport);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  if (Platform.OS !== 'android') return null;

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    try { await job(); } catch { setStatus('That didn’t work (no internet?). Try again later.'); } finally { setBusy(false); setInstalled(modelInstalled()); }
  };
  const hint = support === 'unsupported' ? 'Not supported on this phone (needs a 64-bit phone with 2 GB+ memory).'
    : installed ? 'Downloaded. Spoken amounts in shared videos are read on your phone.'
      : `Optional ${MODEL.mb} MB download. ${support === 'slow' ? 'Your phone may be slow at this.' : 'Your phone should handle this well.'}`;

  return (
    <Field label="Listen to recipe videos" hint={hint}>
      {status ? <Text muted>{status}</Text> : null}
      {support === 'unsupported' ? null : installed ? (
        <>
          <Button label="Test speed" variant="secondary" loading={busy}
            onPress={() => run(async () => { setStatus('Testing…'); setStatus(`About ${await measureSpeed()} s for a 60 s video on this phone.`); })} />
          <Button label="Remove (free up space)" variant="ghost" disabled={busy}
            onPress={() => run(async () => { await removeModel(); useAppStore.getState().setListenVideos('off'); setStatus(''); })} />
        </>
      ) : (
        <Button label={`Download (${MODEL.mb} MB)`} variant="secondary" loading={busy}
          onPress={() => run(async () => {
            await downloadModel((f) => setStatus(`Downloading… ${Math.round(f * 100)}%`));
            useAppStore.getState().setListenVideos('on');
            setStatus('Ready.');
          })} />
      )}
    </Field>
  );
}
