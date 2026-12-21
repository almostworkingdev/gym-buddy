import { Linking } from 'react-native';
import Constants from 'expo-constants';

import { REPORT_EMAIL } from '@/config';
import { reportBody } from '@/domain/report';

export function installErrorLog() {}
export function lastError() { return null; }
export async function reportProblem(): Promise<void> {
  const version = Constants.expoConfig?.version ?? '?';
  const body = reportBody({ version, versionCode: 0, os: `Web · ${globalThis.navigator?.userAgent ?? ''}`.slice(0, 120), model: null, lastError: null });
  await Linking.openURL(`mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(`Gym Buddy problem (${version})`)}&body=${encodeURIComponent(body)}`);
}
