import type { SharePayload } from 'expo-sharing';

export type SharedFile = { uri: string; kind: 'image' | 'video' };

/** Where to go when something is shared into Gym Buddy (no network here — links are read later, by the user's screen). */
export function routeForShare(payloads: SharePayload[]) {
  const files: SharedFile[] = payloads
    .filter((p) => p.shareType === 'image' || p.shareType === 'video')
    .map((p) => ({ uri: p.value, kind: p.shareType as SharedFile['kind'] }));
  if (files.length) return { pathname: '/recipes/read' as const, params: { files: JSON.stringify(files) } };
  const text = payloads.filter((p) => p.shareType === 'text' || p.shareType === 'url').map((p) => p.value).join('\n').trim();
  if (!text) return null;
  const link = text.match(/https?:\/\/\S*tiktok\.com\S*/i)?.[0];
  return { pathname: '/recipes/import' as const, params: link ? { link, auto: '1' } : { caption: text, auto: '1' } };
}
