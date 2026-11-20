import { DEFAULT_THEME_ID, MONGRONG_PALETTE, THEMES, color, themeById, type Palette } from '../../src/presentation/theme';

// 색 테마(themes REQ-001)

/** WCAG 2.x 상대 휘도와 대비 */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('테마 6개, 기본은 몽롱이고 몽롱은 어두운 바탕에 라벤더 강조색(AC-001, 2026-11-20 주황에서 변경)', () => {
  expect(THEMES.map((t) => t.name)).toEqual(['몽롱', '화이트 블루', '네이비 코랄', '암실 레드', '세이지 그린', '필름 옐로']);
  expect(new Set(THEMES.map((t) => t.id)).size).toBe(6);
  expect(DEFAULT_THEME_ID).toBe('mongrong');
  expect(color).toBe(MONGRONG_PALETTE);
  expect(MONGRONG_PALETTE).toMatchObject({ bg: '#0E0D0B', text: '#F3EEE6', textMuted: '#A79F92', accent: '#B9A5F7', onAccent: '#1B1530' });
});

test('모르는 값·빈 값이면 몽롱(AC-005의 화면 쪽)', () => {
  expect(themeById('sage').name).toBe('세이지 그린');
  expect(themeById('neon').id).toBe('mongrong');
  expect(themeById(null).id).toBe('mongrong');
});

// 글자 4.5:1, 강조 선 3:1(AC-002)
const rules: [keyof Palette, keyof Palette, number][] = [
  ['text', 'bg', 4.5],
  ['text', 'surface', 4.5],
  ['text', 'surfaceRaised', 4.5],
  ['textMuted', 'bg', 4.5],
  ['textMuted', 'surface', 4.5],
  ['accentText', 'bg', 4.5],
  ['accentText', 'surface', 4.5],
  ['onAccent', 'accentFill', 4.5],
  ['accent', 'bg', 3],
  ['accent', 'surfaceRaised', 3],
  ['danger', 'surface', 3],
];
test.each(THEMES.map((t) => [t.name, t] as const))('%s 테마 대비(AC-002)', (_name, theme) => {
  const failures = rules
    .map(([fg, bg, min]) => ({ pair: `${fg}/${bg}`, ratio: Math.round(contrast(theme.palette[fg], theme.palette[bg]) * 100) / 100, min }))
    .filter((r) => r.ratio < r.min);
  expect(failures).toEqual([]);
  expect(theme.dark).toBe(luminance(theme.palette.bg) < 0.2);
});
