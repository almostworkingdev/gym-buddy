import type { TextStyle } from 'react-native';

export type ThemeMode = 'dark' | 'light' | 'system';

type ColorKey =
  | 'bg' | 'surface' | 'surfaceRaised' | 'border' | 'text' | 'textMuted' | 'textFaint'
  | 'primary' | 'onPrimary' | 'primarySoft' | 'accent' | 'success' | 'warning' | 'danger';

export interface Theme {
  dark: boolean;
  color: Record<ColorKey, string>;
  space: (n: number) => number;
  radius: { sm: 6; md: 8; lg: 10; pill: 999 };
  font: { display: string; heading: string; body: string; bodyBold: string };
  type: Record<'display' | 'h1' | 'h2' | 'body' | 'label' | 'number' | 'caption', TextStyle>;
}

/** Space Grotesk for titles and numbers, Inter for reading. */
export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  heading: 'SpaceGrotesk_700Bold',
  body: 'Inter_400Regular',
  bodyBold: 'Inter_600SemiBold',
};

const space = (n: number) => n * 4;
const radius = { sm: 6, md: 8, lg: 10, pill: 999 } as const;

function typeScale(): Theme['type'] {
  return {
    display: { fontFamily: fonts.display, fontSize: 52, lineHeight: 54 },
    h1: { fontFamily: fonts.display, fontSize: 34, lineHeight: 38 },
    h2: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 24 },
    body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
    label: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 18 },
    number: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, fontVariant: ['tabular-nums'] },
    caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17 },
  };
}

export const darkTheme: Theme = {
  dark: true,
  color: {
    bg: '#0C0C0D', surface: '#17171A', surfaceRaised: '#222226', border: '#26262B',
    text: '#F4F4F5', textMuted: '#8D8D96', textFaint: '#6B6B74',
    // Orange only marks the next thing to do and progress; never decoration.
    primary: '#FF6B35', onPrimary: '#111111', primarySoft: '#222226',
    accent: '#FF6B35', success: '#5FCB8A', warning: '#E8B04A', danger: '#F07A6E',
  },
  space, radius, font: fonts, type: typeScale(),
};

export const lightTheme: Theme = {
  dark: false,
  color: {
    bg: '#F5F4F1', surface: '#FFFFFF', surfaceRaised: '#ECEBE7', border: '#E2E0DA',
    text: '#141414', textMuted: '#5F5E59', textFaint: '#8E8C86',
    primary: '#E8602A', onPrimary: '#111111', primarySoft: '#ECEBE7',
    accent: '#B8481B', success: '#1B7F4B', warning: '#9A6A12', danger: '#B4302A',
  },
  space, radius, font: fonts, type: typeScale(),
};

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
