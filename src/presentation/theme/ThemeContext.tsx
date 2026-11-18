import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { THEMES, type Palette, type Theme } from './palettes';

const ThemeContext = createContext<Theme>(THEMES[0]);

/** 고른 테마를 앱 전체에 내려준다(themes REQ-002). Provider가 없으면 기본(몽롱) */
export function ThemeProvider({ theme, children }: { theme: Theme; children: ReactNode }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** 지금 테마의 색 */
export function usePalette(): Palette {
  return useContext(ThemeContext).palette;
}

/** 색에 따라 스타일을 만든다. 테마가 바뀔 때만 다시 만든다 */
export function useThemedStyles<T>(make: (color: Palette) => T): T {
  const palette = usePalette();
  return useMemo(() => make(palette), [make, palette]);
}
