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
    void checkForUpdate().then((m) => {
      if (!live) return;
      useAppStore.getState().setLastUpdateCheck(Date.now());
      setUpdate(m);
      if (!m) onNone?.();
    });
    return () => { live = false; };
  }, [force, onNone]);
  if (!update) return null;
  const mb = Math.round(update.apk.bytes / 1e6);
  const go = async () => {
    setState({ pct: 0 });
    try { await downloadAndInstall(update, (f) => setState({ pct: Math.round(f * 100) })); setState({}); }
    catch { setState({ error: 'Download failed. Check your connection and try again.' }); }
  };
  return (
    <Card highlight>
      <Text variant="h2">Update to {update.version}</Text>
      {update.notes ? <Text muted>{update.notes}</Text> : null}
      {state.error ? <Text>{state.error}</Text> : null}
      <Button label={state.pct !== undefined ? `Downloading… ${state.pct}%` : `Update (${mb} MB)`} disabled={state.pct !== undefined} onPress={go} />
      <Text variant="caption" muted>Android will ask you to confirm the install. Your data stays.</Text>
    </Card>
  );
}
