import { Platform } from 'react-native';
import type { WidgetProps } from '@/domain/widget';

let last = '';

/** Pushes new numbers to the Android home screen widget (only when they changed). */
export function syncWidget(props: WidgetProps | null) {
  if (Platform.OS !== 'android') return;
  try {
    // Loaded lazily (the native module exists only in the Android app), but always loaded on Android:
    // loading it registers the layout, so a widget added before setup shows a placeholder, not an error.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { todayWidget } = require('@/widgets/today') as typeof import('@/widgets/today');
    if (!props) return;
    const key = JSON.stringify(props);
    if (key === last) return;
    last = key;
    todayWidget.updateSnapshot(props);
  } catch { /* no widget support on this phone */ }
}
