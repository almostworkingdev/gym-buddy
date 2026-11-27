import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { newId } from '@/domain/units';

/** Opens camera or library; copies the photo into the app's own folder so it survives cache clears. */
export async function takeOrPickPhoto(source: 'camera' | 'library'): Promise<string | null> {
  if (source === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) throw new Error('camera-denied');
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled) return null;
  const uri = res.assets[0].uri;
  if (Platform.OS === 'web') return uri; // shortcut: web keeps the blob url, lost on reload; Plan 6 revisits web
  const dir = new Directory(Paths.document, 'photos');
  if (!dir.exists) dir.create({ intermediates: true });
  const dest = new File(dir, `${newId()}.jpg`);
  new File(uri).copy(dest);
  return dest.uri;
}

/** Removes a progress photo file; ignores ones already gone. */
export function deletePhoto(uri: string): void {
  if (Platform.OS === 'web') return;
  try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* already gone */ }
}

export function photoExists(uri: string): boolean {
  if (Platform.OS === 'web') return true;
  try { return new File(uri).exists; } catch { return false; }
}
