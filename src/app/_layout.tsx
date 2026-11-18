import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';

import { container } from '../bootstrap/container';
import { wrapWithSentry } from '../infrastructure';
import { ThemeProvider, themeById, type Theme } from '../presentation';

// container를 먼저 불러 Sentry를 켠다(initSentry는 한 번만 실행된다). DSN이 없으면 꺼진 채로 동작한다(AC-019).

function RootLayout() {
  // 저장된 테마를 읽을 때까지(파일 하나) 아무것도 그리지 않는다: 기본 색이 잠깐 보였다가 바뀌지 않게(themes REQ-003)
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    let alive = true;
    void container.loadTheme().then((id) => {
      if (alive) setTheme(themeById(id));
    });
    return () => {
      alive = false;
    };
  }, []);
  if (!theme) return null;

  const choose = (next: Theme) => {
    setTheme(next);
    void container.saveTheme(next.id);
  };

  return (
    <ThemeProvider theme={theme} onChoose={choose}>
      {/* 이 앱은 화면마다 상태 막대 모양을 정한다(UIViewControllerBasedStatusBarAppearance). 밝은 테마는 어두운 글자 */}
      <Stack screenOptions={{ headerShown: false, statusBarStyle: theme.dark ? 'light' : 'dark', contentStyle: { backgroundColor: theme.palette.bg } }} />
    </ThemeProvider>
  );
}

export default wrapWithSentry(RootLayout);
