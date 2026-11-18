import { File, Paths } from 'expo-file-system';

import type { ThemeStore } from '../../application';

// 테마 선택을 앱 문서 폴더의 theme.json에 둔다(themes REQ-003). 앱을 지우기 전까지 남는다
// 파일은 읽고 쓸 때만 연다. 만들 때 문서 폴더를 건드리면 Release 빌드의 경로 정보 생성(Node·웹에서 앱 코드를 불러옴)이 멈춘다
export class FileThemeStore implements ThemeStore {
  private file(): File {
    return new File(Paths.document, 'theme.json');
  }

  async load(): Promise<string | null> {
    const file = this.file();
    if (!file.exists) return null;
    const parsed: unknown = JSON.parse(await file.text());
    const theme = typeof parsed === 'object' && parsed !== null ? (parsed as { theme?: unknown }).theme : undefined;
    return typeof theme === 'string' ? theme : null;
  }

  async save(themeId: string): Promise<void> {
    await this.file().write(JSON.stringify({ theme: themeId }));
  }
}
