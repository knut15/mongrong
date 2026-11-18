import type { ErrorReporter, ThemeStore } from './ports';

// 테마 선택 저장·불러오기(themes REQ-003). 실패해도 앱은 기본 테마로 계속 쓴다(보고만 한다)

export async function loadThemeId(deps: { store: ThemeStore; reporter: ErrorReporter }): Promise<string | null> {
  try {
    return await deps.store.load();
  } catch (error) {
    deps.reporter.report(error, { feature: 'theme-load' });
    return null;
  }
}

export async function saveThemeId(deps: { store: ThemeStore; reporter: ErrorReporter }, themeId: string): Promise<boolean> {
  try {
    await deps.store.save(themeId);
    return true;
  } catch (error) {
    deps.reporter.report(error, { feature: 'theme-save' });
    return false;
  }
}
