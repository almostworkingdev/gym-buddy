import type { TextStyle } from 'react-native';

export type ThemeMode = 'dark' | 'light' | 'system';

type ColorKey =
  | 'bg' | 'surface' | 'surfaceRaised' | 'border' | 'text' | 'textMuted'
  | 'primary' | 'onPrimary' | 'primarySoft' | 'accent' | 'success' | 'warning' | 'danger';

export interface Theme {
  dark: boolean;
  color: Record<ColorKey, string>;
  space: (n: number) => number;
  radius: { sm: 8; md: 14; lg: 22; pill: 999 };
  font: { display: string; heading: string; body: string; bodyBold: string };
  type: Record<'display' | 'h1' | 'h2' | 'body' | 'label' | 'number' | 'caption', TextStyle>;
}

export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  heading: 'SpaceGrotesk_600SemiBold',
  body: 'Inter_400Regular',
  bodyBold: 'Inter_600SemiBold',
};

const space = (n: number) => n * 4;
const radius = { sm: 8, md: 14, lg: 22, pill: 999 } as const;

function typeScale(): Theme['type'] {
  return {
    display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.5 },
    h1: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
    h2: { fontFamily: fonts.heading, fontSize: 19, lineHeight: 24 },
    body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
    label: { fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 16, letterSpacing: 0.4, textTransform: 'uppercase' },
    number: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, fontVariant: ['tabular-nums'] },
    caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  };
}

export const darkTheme: Theme = {
  dark: true,
  color: {
    bg: '#0E0F12', surface: '#17191E', surfaceRaised: '#21242B', border: '#2D313A',
    text: '#F3F4F6', textMuted: '#A3A9B5',
    primary: '#FF6B35', onPrimary: '#16100C', primarySoft: '#3A2219',
    accent: '#4CC9F0', success: '#34D399', warning: '#FBBF24', danger: '#F87171',
  },
  space, radius, font: fonts, type: typeScale(),
};

export const lightTheme: Theme = {
  dark: false,
  color: {
    bg: '#FAF7F2', surface: '#FFFFFF', surfaceRaised: '#F3EEE7', border: '#E4DDD3',
    text: '#1A1B1F', textMuted: '#5B6170',
    primary: '#F26A30', onPrimary: '#16100C', primarySoft: '#FDE5D9',
    accent: '#0B7FA0', success: '#0E8F61', warning: '#B7791F', danger: '#C53030',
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
