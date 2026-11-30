import { Alert, Platform } from 'react-native';
import { useAppStore } from '@/state/useAppStore';

/** After a goal/experience change: offer to rebuild the routine (keeps history and weights). */
export function confirmRebuild() {
  const st = useAppStore.getState();
  if (!st.routine) return;
  const body = 'Your routine was built for your old goal. Rebuild it to match? Your history and weights stay.';
  if (Platform.OS === 'web') { if (globalThis.confirm?.(body) ?? true) st.rebuildForProfile(); return; }
  Alert.alert('Rebuild your routine?', body, [{ text: 'Keep current', style: 'cancel' }, { text: 'Rebuild', onPress: () => st.rebuildForProfile() }]);
}
