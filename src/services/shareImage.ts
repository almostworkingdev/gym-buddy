import { shareAsync } from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Saves the card as a PNG on the phone and opens the share sheet. The user picks where it goes. */
export async function shareImage(ref: RefObject<ComponentRef<typeof View> | null>): Promise<boolean> {
  if (!ref.current) return false;
  const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' });
  await shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your progress' });
  return true;
}
