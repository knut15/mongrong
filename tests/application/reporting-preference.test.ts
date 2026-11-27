import { loadReportingEnabled, saveReportingEnabled } from '../../src/application';
import { FakeReporter, FakeReportingStore } from './fakes';

// 오류 보고 선택 저장·불러오기(crash-report-toggle REQ-001)
describe('오류 보고 선택', () => {
  test('저장된 값이 없으면 켜짐(AC-001)', async () => {
    const reporter = new FakeReporter();
    expect(await loadReportingEnabled({ store: new FakeReportingStore(null), reporter })).toBe(true);
    expect(reporter.reports).toHaveLength(0);
  });

  test('읽기 실패는 켜짐이고 1번 보고(AC-001)', async () => {
    const reporter = new FakeReporter();
    const error = new Error('disk');
    expect(await loadReportingEnabled({ store: new FakeReportingStore(null, { load: error }), reporter })).toBe(true);
    expect(reporter.reports).toEqual([{ error, context: { feature: 'reporting-load' } }]);
  });

  test('끔으로 저장하면 다시 읽을 때 false(AC-002), 저장 실패는 false와 보고', async () => {
    const store = new FakeReportingStore();
    const reporter = new FakeReporter();
    expect(await saveReportingEnabled({ store, reporter }, false)).toBe(true);
    expect(await loadReportingEnabled({ store, reporter })).toBe(false);
    const failing = new FakeReportingStore(null, { save: new Error('full') });
    expect(await saveReportingEnabled({ store: failing, reporter }, false)).toBe(false);
    expect(reporter.reports.map((r) => r.context.feature)).toEqual(['reporting-save']);
  });
});
