import { File, Paths } from 'expo-file-system';

import type { ReportingPreferenceStore } from '../../application';

// 오류 보고 선택을 앱 문서 폴더의 reporting.json에 둔다(crash-report-toggle REQ-001). 앱을 지우기 전까지 남는다
// 파일은 읽고 쓸 때만 연다(theme-store.ts와 같은 이유: 만들 때 문서 폴더를 건드리면 Release 빌드의 경로 정보 생성이 멈춘다)
export class FileReportingStore implements ReportingPreferenceStore {
  private file(): File {
    return new File(Paths.document, 'reporting.json');
  }

  async load(): Promise<boolean | null> {
    const file = this.file();
    if (!file.exists) return null;
    const parsed: unknown = JSON.parse(await file.text());
    const enabled = typeof parsed === 'object' && parsed !== null ? (parsed as { enabled?: unknown }).enabled : undefined;
    return typeof enabled === 'boolean' ? enabled : null;
  }

  async save(enabled: boolean): Promise<void> {
    await this.file().write(JSON.stringify({ enabled }));
  }
}
