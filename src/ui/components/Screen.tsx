import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useReportScroll } from '../tabBarScroll';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

type Props = { title?: string; subtitle?: string; right?: React.ReactNode; children: React.ReactNode; scroll?: boolean; footer?: React.ReactNode; big?: boolean };

export function Screen({ title, subtitle, right, children, scroll = true, footer, big }: Props) {
  const t = useTheme();
  const report = useReportScroll();
  const header = title ? (
    <View style={[styles.header, { marginBottom: t.space(5) }]}>
      <View style={{ flex: 1 }}>
        {subtitle ? <Text variant="label" muted>{subtitle}</Text> : null}
        <Text variant={big ? 'display' : 'h1'} accessibilityRole="header">{title}</Text>
      </View>
      {right}
    </View>
  ) : null;
  const pad = { paddingHorizontal: t.space(5), paddingTop: t.space(5), paddingBottom: t.space(8) };
  return (
    <SafeAreaView edges={['top']} style={[styles.fill, { backgroundColor: t.color.bg }]}>
      {/* Shrinks the screen when the keyboard opens so focused fields and the footer stay visible. */}
      <KeyboardAvoidingView testID="keyboard-avoider" behavior="padding" style={styles.fill}>
      {scroll ? (
        <ScrollView contentContainerStyle={[pad, { gap: t.space(3) }, report ? { paddingBottom: 112 } : null]}
          onScroll={report ? (e) => report(e.nativeEvent.contentOffset.y) : undefined} scrollEventThrottle={32} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, pad, { gap: t.space(3) }]}>{header}{children}</View>
      )}
      {footer ? <View style={{ paddingHorizontal: t.space(5), paddingVertical: t.space(4), borderTopWidth: 1, borderColor: t.color.border, backgroundColor: t.color.bg }}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 }, header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 } });
