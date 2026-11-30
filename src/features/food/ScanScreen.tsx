import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, View } from 'react-native';

import { lookupBarcode, type Draft } from '@/domain/off';
import type { Food } from '@/domain/types';
import { parseDecimal } from '@/domain/units';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Screen, Text, TextField, useTheme } from '@/ui';

const MESSAGES = {
  partial: 'Open Food Facts has this product but not all the numbers. Fill in the rest from the label.',
  'not-found': 'This product isn’t in Open Food Facts yet. Add it from the label and it’ll be instant next time.',
  offline: 'Couldn’t reach Open Food Facts (no internet?). Add it from the label.',
};

export function ScanScreen() {
  const t = useTheme();
  const [perm, requestPerm] = useCameraPermissions();
  const [code, setCode] = useState<string | null>(null);
  const [form, setForm] = useState<{ why: keyof typeof MESSAGES; name: string; protein: string; kcal: string; serving: string } | null>(null);

  const busy = useRef(false); // camera can fire several events before a re-render
  const go = (f: Food) => router.dismissTo({ pathname: '/food', params: { pick: f.id, at: String(Date.now()) } });
  const onScan = async (data: string) => {
    if (busy.current) return;
    busy.current = true;
    setCode(data);
    const st = useAppStore.getState();
    const cached = st.food.foods.find((f) => f.barcode === data);
    if (cached) return go(cached);
    const r = await lookupBarcode(data, fetch);
    if (r.kind === 'found') return go(useAppStore.getState().saveFood(r.food));
    const d: Partial<Draft> = r.kind === 'partial' ? r.draft : {};
    setForm({ why: r.kind, name: d.name ?? '', protein: d.protein?.toString() ?? '', kcal: d.kcal?.toString() ?? '', serving: d.servingG?.toString() ?? '' });
  };
  const save = () => {
    if (!form || !code) return;
    const protein = parseDecimal(form.protein);
    const kcal = parseDecimal(form.kcal);
    if (!form.name.trim() || protein === null || kcal === null) return;
    const servingG = parseDecimal(form.serving) ?? undefined;
    go(useAppStore.getState().saveFood({
      name: form.name.trim(), barcode: code, source: 'custom', per100: { protein, kcal },
      ...(servingG ? { servingG, servingName: `${servingG} g serving` } : {}),
    }));
  };

  if (form) {
    return (
      <Screen title="Add this food">
        <Text muted>{MESSAGES[form.why]}</Text>
        <TextField label="Food name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
        <TextField label="Protein per 100 g" value={form.protein} onChangeText={(protein) => setForm({ ...form, protein })} keyboardType="decimal-pad" />
        <TextField label="Calories per 100 g" value={form.kcal} onChangeText={(kcal) => setForm({ ...form, kcal })} keyboardType="decimal-pad" hint="kcal, not kJ (kJ ÷ 4.2)" />
        <TextField label="Serving size in grams (optional)" value={form.serving} onChangeText={(serving) => setForm({ ...form, serving })} keyboardType="decimal-pad" />
        <Button label="Save food" size="lg" onPress={save} disabled={!form.name.trim() || parseDecimal(form.protein) === null || parseDecimal(form.kcal) === null} />
        <Button label="Scan again" variant="ghost" onPress={() => { setForm(null); setCode(null); busy.current = false; }} />
      </Screen>
    );
  }
  if (!perm) return <Screen title="Scan barcode"><Text muted>Starting camera…</Text></Screen>;
  if (!perm.granted) {
    return (
      <Screen title="Scan barcode">
        <Text muted>Gym Buddy needs the camera to read barcodes. Only the barcode number is sent to Open Food Facts to look up the product.</Text>
        {perm.canAskAgain
          ? <Button label="Allow camera" onPress={requestPerm} />
          : <Button label="Open settings" onPress={() => Linking.openSettings()} />}
      </Screen>
    );
  }
  return (
    <Screen title="Scan barcode" scroll={false}>
      <View style={{ flex: 1, borderRadius: t.radius.lg, overflow: 'hidden', backgroundColor: '#000' }}>
        <CameraView style={{ flex: 1 }} facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={code ? undefined : (r) => { void onScan(r.data); }} />
      </View>
      <Card>
        <Text muted>{code ? `Looking up ${code}…` : 'Point at the barcode on the pack.'}</Text>
      </Card>
    </Screen>
  );
}
