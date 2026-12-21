import { useEffect, useState } from 'react';

import type { UpdateManifest } from '@/domain/update';
import { checkForUpdate, downloadAndInstall } from '@/services/updater';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Text } from '@/ui';

const DAY = 86_400_000;

/** Home: "Update to x.y.z" when GitHub has a newer build. Checks at most once a day (or always when `force`). */
export function UpdateBanner({ force = false, onNone }: { force?: boolean; onNone?: () => void }) {
  const [update, setUpdate] = useState<UpdateManifest | null>(null);
  const [state, setState] = useState<{ pct?: number; error?: string }>({});
  useEffect(() => {
    const st = useAppStore.getState();
    if (!force && Date.now() - (st.settings.lastUpdateCheck ?? 0) < DAY) return;
    let live = true;
    void checkForUpdate().then(({ checked, update: m }) => {
      if (!live) return;
      // Only a check that reached GitHub counts; offline → try again next time the app opens.
      if (checked) useAppStore.getState().setLastUpdateCheck(Date.now());
      setUpdate(m);
      if (!m && checked) onNone?.();
      if (!checked && force) setState({ error: 'Couldn’t reach GitHub. Check your connection and try again.' });
    });
    return () => { live = false; };
  }, [force, onNone]);
  if (!update) return state.error ? <Text muted style={{ textAlign: 'center' }}>{state.error}</Text> : null;
  const mb = Math.round(update.apk.bytes / 1e6);
  const go = async () => {
    setState({ pct: 0 });
    try { await downloadAndInstall(update, (f) => setState({ pct: Math.round(f * 100) })); setState({}); }
    catch (e) {
      setState({ error: (e as Error).message === 'bad-download'
        ? 'The download didn’t match the release. It may still be uploading; try again in a few minutes.'
        : 'Download failed. Check your connection and try again.' });
    }
  };
  return (
    <Card highlight>
      <Text variant="h2">Update to {update.version}</Text>
      {update.notes ? <Text muted>{update.notes}</Text> : null}
      {state.error ? <Text>{state.error}</Text> : null}
      <Button label={state.pct !== undefined ? `Downloading… ${state.pct}%` : `Update (${mb} MB)`} disabled={state.pct !== undefined} onPress={go} />
      <Text variant="caption" muted>Wi-Fi recommended. Android will ask you to confirm the install; the first time it may ask you to allow installs from Gym Buddy. Your data stays.</Text>
    </Card>
  );
}
