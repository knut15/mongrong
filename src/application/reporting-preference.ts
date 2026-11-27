import type { ErrorReporter, ReportingPreferenceStore } from './ports';

// 오류 보고 선택 저장·불러오기(crash-report-toggle REQ-001). 기본은 켜짐이고, 읽기에 실패해도 켜짐으로 본다(보고만 한다)

export async function loadReportingEnabled(deps: { store: ReportingPreferenceStore; reporter: ErrorReporter }): Promise<boolean> {
  try {
    return (await deps.store.load()) ?? true;
  } catch (error) {
    deps.reporter.report(error, { feature: 'reporting-load' });
    return true;
  }
}

export async function saveReportingEnabled(deps: { store: ReportingPreferenceStore; reporter: ErrorReporter }, enabled: boolean): Promise<boolean> {
  try {
    await deps.store.save(enabled);
    return true;
  } catch (error) {
    deps.reporter.report(error, { feature: 'reporting-save' });
    return false;
  }
}
