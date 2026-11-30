import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentRef, RefObject } from 'react';
import { View } from 'react-native';

import { Text, useTheme } from '@/ui';

/** The image people share. App artwork only — no photos, no gym logos. */
export function ShareCard({ headline, stats, cardRef }: { headline: string; stats: { label: string; value: string }[]; cardRef: RefObject<ComponentRef<typeof View> | null> }) {
  const t = useTheme();
  return (
    <View ref={cardRef} collapsable={false} style={{ backgroundColor: '#16181D', borderRadius: 24, padding: 24, gap: 18, aspectRatio: 4 / 5, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#FF6B35', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="barbell" size={24} color="#FFFFFF" />
        </View>
        <Text variant="h2" color="#FFFFFF">Gym Buddy</Text>
      </View>
      <Text variant="display" color="#FFFFFF" style={{ fontSize: 34, lineHeight: 40 }}>{headline}</Text>
      <View style={{ gap: 10 }}>
        {stats.map((s) => (
          <View key={s.label} style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#2A2D35', paddingTop: 10 }}>
            <Text color="#9AA0AA">{s.label}</Text>
            <Text color="#FFFFFF" style={{ fontFamily: t.font.bodyBold }}>{s.value}</Text>
          </View>
        ))}
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: '#FF6B35', width: '40%' }} />
    </View>
  );
}
