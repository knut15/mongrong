import { loadThemeId, saveThemeId } from '../../src/application';
import { FakeReporter, FakeThemeStore } from './fakes';

// 테마 선택 저장·불러오기(themes REQ-003)
describe('테마 선택 유지', () => {
  test('저장된 값이 세이지 그린이면 그 값(AC-006)', async () => {
    const reporter = new FakeReporter();
    expect(await loadThemeId({ store: new FakeThemeStore('sage'), reporter })).toBe('sage');
    expect(reporter.reports).toHaveLength(0);
  });

  test('저장된 값이 없으면 null(화면이 몽롱으로)(AC-005)', async () => {
    expect(await loadThemeId({ store: new FakeThemeStore(null), reporter: new FakeReporter() })).toBeNull();
  });

  test('읽기 실패는 null이고 1번 보고(AC-005)', async () => {
    const reporter = new FakeReporter();
    const error = new Error('disk');
    expect(await loadThemeId({ store: new FakeThemeStore(null, { load: error }), reporter })).toBeNull();
    expect(reporter.reports).toEqual([{ error, context: { feature: 'theme-load' } }]);
  });

  test('저장하면 다음에 읽을 때 그 값, 저장 실패는 false와 보고', async () => {
    const store = new FakeThemeStore();
    const reporter = new FakeReporter();
    expect(await saveThemeId({ store, reporter }, 'navyCoral')).toBe(true);
    expect(await loadThemeId({ store, reporter })).toBe('navyCoral');
    const failing = new FakeThemeStore(null, { save: new Error('full') });
    expect(await saveThemeId({ store: failing, reporter }, 'sage')).toBe(false);
    expect(reporter.reports.map((r) => r.context.feature)).toEqual(['theme-save']);
  });
});
