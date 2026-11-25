import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';

export function buzz(kind: 'setDone' | 'restOver' | 'pr') {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'setDone') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else if (kind === 'pr') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Vibration.vibrate([0, 400, 200, 400]);
  } catch { /* haptics unavailable */ }
}
