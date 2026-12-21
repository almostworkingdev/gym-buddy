import { Platform } from 'react-native';
import type { WidgetProps } from '@/domain/widget';

let last = '';

/** Pushes new numbers to the Android home screen widget (only when they changed). */
export function syncWidget(props: WidgetProps | null) {
  if (Platform.OS !== 'android' || !props) return;
  const key = JSON.stringify(props);
  if (key === last) return;
  last = key;
  try {
    // Loaded lazily: the native widget module exists only in the Android app.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { todayWidget } = require('@/widgets/today') as typeof import('@/widgets/today');
    todayWidget.updateSnapshot(props);
  } catch { /* no widget support on this phone */ }
}
