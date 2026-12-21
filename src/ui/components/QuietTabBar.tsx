import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTabBarHidden } from '../tabBarScroll';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

export type TabName = 'index' | 'food' | 'progress' | 'profile';
const TABS: { name: TabName; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { name: 'index', label: 'Home', icon: 'home-outline' },
  { name: 'food', label: 'Food', icon: 'restaurant-outline' },
  { name: 'progress', label: 'Progress', icon: 'trending-up-outline' },
  { name: 'profile', label: 'You', icon: 'person-outline' },
];

/** Four icons, no box: only the current screen is bright and named. Slides away while scrolling down. */
export function QuietTabBar({ active, onPress }: { active: TabName; onPress: (name: string) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const hidden = useTabBarHidden();
  const [y] = useState(() => new Animated.Value(0));
  const height = 64 + insets.bottom;
  useEffect(() => {
    Animated.timing(y, { toValue: hidden ? height : 0, duration: 200, useNativeDriver: true }).start();
  }, [hidden, height, y]);
  return (
    <Animated.View style={[styles.wrap, { height: height + 24, transform: [{ translateY: y }] }]}>
      <LinearGradient colors={[`${t.color.bg}00`, t.color.bg]} locations={[0, 0.4]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={[styles.row, { paddingBottom: insets.bottom + 6 }]}>
        {TABS.map((tab) => {
          const on = tab.name === active;
          const color = on ? t.color.text : t.color.textFaint;
          return (
            <Pressable key={tab.name} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{ selected: on }}
              onPress={() => onPress(tab.name)} style={styles.tab} hitSlop={4}>
              <Ionicons name={tab.icon} size={24} color={color} />
              {on ? <Text variant="caption" color={color} style={{ fontFamily: t.font.bodyBold, fontSize: 11, lineHeight: 14 }}>{tab.label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  row: { flexDirection: 'row' },
  tab: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
