import Constants from 'expo-constants';
import * as Device from 'expo-device';
import Storage from 'expo-sqlite/kv-store';
import { Linking, Platform } from 'react-native';

import { REPORT_EMAIL } from '@/config';
import { reportBody, shortError, type LoggedError } from '@/domain/report';

const KEY = 'gym-buddy-last-error';

type Handler = (e: unknown, isFatal?: boolean) => void;
declare const ErrorUtils: { getGlobalHandler(): Handler; setGlobalHandler(h: Handler): void } | undefined;

/** Remembers the last uncaught error. Written synchronously: a crash kills the app straight after. */
export function installErrorLog() {
  if (typeof ErrorUtils === 'undefined') return;
  const previous = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((e, isFatal) => {
    try { Storage.setItemSync(KEY, JSON.stringify({ at: Date.now(), ...shortError(e) })); } catch { /* never block the crash */ }
    previous(e, isFatal);
  });
}

export function lastError(): LoggedError | null {
  try { const raw = Storage.getItemSync(KEY); return raw ? (JSON.parse(raw) as LoggedError) : null; } catch { return null; }
}

/** Opens the person's email app with a filled-in report. Nothing is sent unless they tap send. */
export async function reportProblem(): Promise<void> {
  const version = Constants.expoConfig?.version ?? '?';
  const body = reportBody({
    version, versionCode: Constants.expoConfig?.android?.versionCode ?? 0,
    os: `${Platform.OS === 'android' ? 'Android' : Platform.OS} ${Device.osVersion ?? ''}`.trim(),
    model: Device.modelName, lastError: lastError(),
  });
  const subject = `Gym Buddy problem (${version})`;
  await Linking.openURL(`mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
}
