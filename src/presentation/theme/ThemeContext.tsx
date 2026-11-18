import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { THEMES, type Palette, type Theme } from './palettes';

const ThemeContext = createContext<Theme>(THEMES[0]);
const ChooseContext = createContext<(theme: Theme) => void>(() => {});

/** 고른 테마를 앱 전체에 내려준다(themes REQ-002). Provider가 없으면 기본(몽롱) */
export function ThemeProvider({ theme, onChoose, children }: { theme: Theme; onChoose?: (theme: Theme) => void; children: ReactNode }) {
  return (
    <ThemeContext.Provider value={theme}>
      <ChooseContext.Provider value={onChoose ?? noop}>{children}</ChooseContext.Provider>
    </ThemeContext.Provider>
  );
}

const noop = () => {};

/** 지금 테마와 테마 바꾸기(테마 화면 경로가 쓴다) */
export function useThemeChoice(): { theme: Theme; choose: (theme: Theme) => void } {
  return { theme: useContext(ThemeContext), choose: useContext(ChooseContext) };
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
