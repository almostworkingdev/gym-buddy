import type { TextStyle } from 'react-native';

export type ThemeMode = 'dark' | 'light' | 'system';

type ColorKey =
  | 'bg' | 'surface' | 'surfaceRaised' | 'border' | 'text' | 'textMuted'
  | 'primary' | 'onPrimary' | 'primarySoft' | 'accent' | 'success' | 'warning' | 'danger';

export interface Theme {
  dark: boolean;
  color: Record<ColorKey, string>;
  space: (n: number) => number;
  radius: { sm: 6; md: 8; lg: 10; pill: 999 };
  font: { display: string; heading: string; body: string; bodyBold: string };
  type: Record<'display' | 'h1' | 'h2' | 'body' | 'label' | 'number' | 'caption', TextStyle>;
}

/** Barlow Condensed for titles and numbers (gym-signage feel), Barlow for reading. */
export const fonts = {
  display: 'BarlowCondensed_700Bold',
  heading: 'BarlowCondensed_600SemiBold',
  body: 'Barlow_400Regular',
  bodyBold: 'Barlow_600SemiBold',
};

const space = (n: number) => n * 4;
const radius = { sm: 6, md: 8, lg: 10, pill: 999 } as const;

function typeScale(): Theme['type'] {
  return {
    display: { fontFamily: fonts.display, fontSize: 44, lineHeight: 46 },
    h1: { fontFamily: fonts.display, fontSize: 32, lineHeight: 36 },
    h2: { fontFamily: fonts.heading, fontSize: 21, lineHeight: 25 },
    body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
    label: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 18 },
    number: { fontFamily: fonts.display, fontSize: 36, lineHeight: 38, fontVariant: ['tabular-nums'] },
    caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17 },
  };
}

export const darkTheme: Theme = {
  dark: true,
  color: {
    bg: '#0F0F0E', surface: '#1A1A18', surfaceRaised: '#262623', border: '#2F2F2B',
    text: '#F2F1EC', textMuted: '#A3A197',
    primary: '#FF6B35', onPrimary: '#16100C', primarySoft: '#33221A',
    // One accent: the brand orange. "accent" is kept as a token but maps to it.
    accent: '#FF8A5C', success: '#5FCB8A', warning: '#E8B04A', danger: '#F07A6E',
  },
  space, radius, font: fonts, type: typeScale(),
};

export const lightTheme: Theme = {
  dark: false,
  color: {
    bg: '#F4F2ED', surface: '#FFFFFF', surfaceRaised: '#ECE9E2', border: '#DDD9D0',
    text: '#181816', textMuted: '#5C5A53',
    primary: '#F26A30', onPrimary: '#16100C', primarySoft: '#FBE3D6',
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
