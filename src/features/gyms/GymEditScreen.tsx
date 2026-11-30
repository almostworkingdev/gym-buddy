import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';

import { EQUIPMENT, FULL_GYM_EQUIPMENT } from '@/domain/catalog';
import type { EquipmentId, Gym } from '@/domain/types';
import { newId } from '@/domain/units';
import { currentPosition } from '@/services/location';
import { useAppStore } from '@/state/useAppStore';
import { Button, SectionHeader, Screen, Text, TextField, useTheme } from '@/ui';

function confirmDelete(name: string, onOk: () => void) {
  const body = 'Past workouts stay in your history.';
  if (Platform.OS === 'web') { if (globalThis.confirm?.(`Delete ${name}?\n\n${body}`) ?? true) onOk(); return; }
  Alert.alert(`Delete ${name}?`, body, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onOk }]);
}

const GROUPS = ['Free weights', 'Machines', 'Cardio'] as const;

export function GymEditScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const existing = useAppStore((s) => s.gyms.find((g) => g.id === id));
  const upsert = useAppStore((s) => s.upsertGym);
  const remove = useAppStore((s) => s.deleteGym);
  const [name, setName] = useState(existing?.name ?? '');
  const [equipment, setEquipment] = useState<EquipmentId[]>(existing?.equipment ?? []);
  const [info, setInfo] = useState<EquipmentId | null>(null);
  const [location, setLocation] = useState(existing?.location);
  const [locMsg, setLocMsg] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const hereNow = async () => {
    setLocating(true);
    const pos = await currentPosition();
    setLocating(false);
    if (pos) { setLocation(pos); setLocMsg('Location saved. Gym Buddy will suggest this gym when you’re here.'); }
    else setLocMsg('Couldn’t get your location. Check location is on and allowed for Gym Buddy, then try again.');
  };
  const all = equipment.length === FULL_GYM_EQUIPMENT.length;
  const toggle = (q: EquipmentId) => setEquipment((e) => (e.includes(q) ? e.filter((x) => x !== q) : [...e, q]));
  const save = () => {
    const g: Gym = { id: existing?.id ?? newId(), name: name.trim(), equipment, isHome: false, location };
    upsert(g);
    router.back();
  };

  return (
    <Screen
      title={existing ? 'Edit gym' : 'New gym'}
      right={<Button label="Cancel" variant="ghost" onPress={() => router.back()} />}
      footer={<Button label="Save gym" size="lg" onPress={save} disabled={!name.trim()} />}
    >
      <TextField label="Gym name" value={name} onChangeText={setName} placeholder="e.g. Zone Fitness Blue Route" />
      <Button label={location ? 'Update location: I’m here now' : 'I’m here now'} variant="secondary" loading={locating} onPress={() => void hereNow()}
        accessibilityHint="Saves where this gym is so it can be suggested when you arrive" />
      {locMsg ? <Text variant="caption" muted>{locMsg}</Text> : !location ? <Text variant="caption" muted>Tap this while you’re at the gym and we’ll recognise it next time.</Text> : null}
      <Button label={all ? 'Untick everything' : 'Full gym: tick everything'} variant="secondary" onPress={() => setEquipment(all ? [] : FULL_GYM_EQUIPMENT)} />
      <Text variant="caption" muted>Tap ⓘ if you’re not sure what something is.</Text>
      {GROUPS.map((group) => (
        <View key={group} style={{ gap: t.space(2) }}>
          <SectionHeader title={group} />
          <View style={{ borderRadius: t.radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: t.color.border }}>
            {FULL_GYM_EQUIPMENT.filter((q) => EQUIPMENT[q].group === group).map((q, i) => {
              const on = equipment.includes(q);
              return (
                <View key={q} style={{ backgroundColor: t.color.surface, borderTopWidth: i ? 1 : 0, borderColor: t.color.border }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Pressable
                      accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={EQUIPMENT[q].name}
                      onPress={() => toggle(q)}
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.space(3), minHeight: 56, paddingHorizontal: t.space(4) }}
                    >
                      <View style={{ width: 26, height: 26, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.color.primary : 'transparent', borderWidth: 2, borderColor: on ? t.color.primary : t.color.border }}>
                        {on ? <Text variant="caption" color={t.color.onPrimary} style={{ fontFamily: t.font.bodyBold }}>✓</Text> : null}
                      </View>
                      <Text style={{ flex: 1 }}>{EQUIPMENT[q].name}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`What is ${EQUIPMENT[q].name}?`} onPress={() => setInfo(info === q ? null : q)}
                      style={{ width: 52, height: 56, alignItems: 'center', justifyContent: 'center' }}>
                      <Text variant="h2" color={t.color.accent}>ⓘ</Text>
                    </Pressable>
                  </View>
                  {info === q ? <Text variant="caption" muted style={{ paddingHorizontal: t.space(4), paddingBottom: t.space(3) }}>{EQUIPMENT[q].howTo.join(' ')}</Text> : null}
                </View>
              );
            })}
          </View>
        </View>
      ))}
      {existing ? <Button label="Delete gym" variant="danger" onPress={() => confirmDelete(existing.name, () => { remove(existing.id); router.back(); })} /> : null}
    </Screen>
  );
}
