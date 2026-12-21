import { contrastRatio, darkTheme, lightTheme } from '@/ui/theme';

describe.each([['dark', darkTheme], ['light', lightTheme]])('%s theme', (_n, t) => {
  it.each(['text', 'textMuted'] as const)('%s meets AA on bg and surfaces', (k) => {
    for (const bg of [t.color.bg, t.color.surface, t.color.surfaceRaised]) {
      expect(contrastRatio(t.color[k], bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('textFaint is readable as an icon on bg and surface', () => {
    for (const bg of [t.color.bg, t.color.surface]) expect(contrastRatio(t.color.textFaint, bg)).toBeGreaterThanOrEqual(3);
  });
  it('onPrimary meets AA on primary', () => {
    expect(contrastRatio(t.color.onPrimary, t.color.primary)).toBeGreaterThanOrEqual(4.5);
  });
  it('accent and success are readable as large text on surface', () => {
    expect(contrastRatio(t.color.accent, t.color.surface)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(t.color.success, t.color.surface)).toBeGreaterThanOrEqual(3);
  });
});

it('contrast of black on white is 21', () => expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1));
it('space is a 4dp grid', () => expect(darkTheme.space(3)).toBe(12));

it('dark theme uses the graphite palette', () => {
  expect(darkTheme.color).toMatchObject({
    bg: '#0C0C0D', surface: '#17171A', surfaceRaised: '#222226', border: '#26262B',
    text: '#F4F4F5', textMuted: '#8D8D96', primary: '#FF6B35', onPrimary: '#111111',
  });
});
it('headings use Space Grotesk, body uses Inter', () => {
  expect(darkTheme.font.display).toBe('SpaceGrotesk_700Bold');
  expect(darkTheme.font.body).toBe('Inter_400Regular');
});
