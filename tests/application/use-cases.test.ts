import { capturePhoto, createPhotoExporter, pickPhoto } from '../../src/application';
import { DEFAULT_SETTINGS } from '../../src/domain';
import { FakeLibrary, FakePicker, FakeRenderer, FakeReporter, FakeSharer, fixedClock, photo } from './fakes';

describe('pickPhoto(REQ-001, AC-003)', () => {
  test('고른 사진·취소·권한 거부를 그대로 돌려주고 보고하지 않는다', async () => {
    for (const result of [{ kind: 'picked' as const, photo }, { kind: 'cancelled' as const }, { kind: 'denied' as const }]) {
      const reporter = new FakeReporter();
      await expect(pickPhoto({ picker: new FakePicker(async () => result), reporter })).resolves.toEqual(result);
      expect(reporter.reports).toHaveLength(0);
    }
  });
  test('예상하지 못한 실패는 failed로 바꾸고 pick-photo로 한 번 보고한다(AC-017)', async () => {
    const reporter = new FakeReporter();
    const error = new Error('picker crashed');
    await expect(pickPhoto({ picker: new FakePicker(async () => Promise.reject(error)), reporter })).resolves.toEqual({ kind: 'failed' });
    expect(reporter.reports).toEqual([{ error, context: { feature: 'pick-photo' } }]);
  });
});

function setup() {
  const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
  return { ...deps, exporter: createPhotoExporter(deps) };
}

describe('저장(REQ-007)', () => {
  test('렌더 결과 파일을 보관함에 한 번 저장한다. 원본 주소는 저장하지 않는다(AC-012)', async () => {
    const s = setup();
    await expect(s.exporter.save(photo, DEFAULT_SETTINGS)).resolves.toBe('saved');
    expect(s.library.saved).toEqual(['file:///cache/out-1.jpg']);
    expect(s.library.saved).not.toContain(photo.uri);
  });
  test('저장 크기는 긴 변 4096으로 줄인다(AC-013)', async () => {
    const s = setup();
    await s.exporter.save(photo, DEFAULT_SETTINGS);
    expect(s.renderer.requests[0].size).toEqual({ width: 4096, height: 2731 });
  });
  test('날짜 각인을 켜면 촬영일, 끄면 null을 넘긴다', async () => {
    const s = setup();
    await s.exporter.save(photo, { ...DEFAULT_SETTINGS, effects: { ...DEFAULT_SETTINGS.effects, dateStamp: true } });
    await s.exporter.save(photo, DEFAULT_SETTINGS);
    expect(s.renderer.requests.map((r) => r.stamp)).toEqual(["'24 03 05", null]);
  });
  test('촬영일(EXIF)이 없는 사진도 날짜 각인을 켜면 오늘 날짜로 저장·공유된다(Sentry MONGRONG-5)', async () => {
    const s = setup();
    const noDate = { ...photo, exifDate: null };
    const on = { ...DEFAULT_SETTINGS, effects: { ...DEFAULT_SETTINGS.effects, dateStamp: true } };
    await expect(s.exporter.save(noDate, on)).resolves.toBe('saved');
    await expect(s.exporter.share(noDate, on)).resolves.toBe('shared');
    expect(s.reporter.reports).toHaveLength(0);
    expect(s.renderer.requests[0].stamp).not.toBeNull();
  });
  test('저장 중 다시 누르면 렌더·저장이 한 번만 일어난다(AC-014)', async () => {
    const s = setup();
    s.renderer.hold = true;
    const first = s.exporter.save(photo, DEFAULT_SETTINGS);
    const second = s.exporter.save(photo, DEFAULT_SETTINGS);
    expect(s.exporter.isBusy()).toBe(true);
    await Promise.resolve();
    s.renderer.release?.();
    await expect(Promise.all([first, second])).resolves.toEqual(['saved', 'saved']);
    expect(s.renderer.requests).toHaveLength(1);
    expect(s.library.saved).toHaveLength(1);
    expect(s.exporter.isBusy()).toBe(false);
  });
  test('권한 거부는 denied이고 보고하지 않는다. 실패는 failed이고 save-photo로 보고한다(AC-015, AC-017)', async () => {
    const s = setup();
    s.library.answer = 'denied';
    await expect(s.exporter.save(photo, DEFAULT_SETTINGS)).resolves.toBe('denied');
    expect(s.reporter.reports).toHaveLength(0);
    const error = new Error('encode failed');
    s.renderer.fail = error;
    await expect(s.exporter.save(photo, DEFAULT_SETTINGS)).resolves.toBe('failed');
    expect(s.reporter.reports).toEqual([{ error, context: { feature: 'save-photo' } }]);
  });
  test('실패 뒤에는 다시 저장할 수 있다', async () => {
    const s = setup();
    s.renderer.fail = new Error('x');
    await s.exporter.save(photo, DEFAULT_SETTINGS);
    s.renderer.fail = null;
    await expect(s.exporter.save(photo, DEFAULT_SETTINGS)).resolves.toBe('saved');
  });
});

describe('공유(REQ-008, AC-016)', () => {
  test('렌더 결과 파일로 공유하고 취소도 오류가 아니다', async () => {
    const s = setup();
    await expect(s.exporter.share(photo, DEFAULT_SETTINGS)).resolves.toBe('shared');
    s.sharer.answer = 'cancelled';
    await expect(s.exporter.share(photo, DEFAULT_SETTINGS)).resolves.toBe('cancelled');
    expect(s.sharer.shared).toEqual(['file:///cache/out-1.jpg', 'file:///cache/out-2.jpg']);
    expect(s.reporter.reports).toHaveLength(0);
  });
  test('공유 실패는 share-photo로 보고한다', async () => {
    const s = setup();
    s.renderer.fail = new Error('x');
    await expect(s.exporter.share(photo, DEFAULT_SETTINGS)).resolves.toBe('failed');
    expect(s.reporter.reports[0].context).toEqual({ feature: 'share-photo' });
  });
});

describe('capturePhoto(camera-capture)', () => {
  test('찍음·취소·권한 거부·카메라 없음은 그대로 돌려주고 보고하지 않는다(AC-003, AC-004)', async () => {
    for (const result of [{ kind: 'picked' as const, photo }, { kind: 'cancelled' as const }, { kind: 'denied' as const }, { kind: 'unavailable' as const }]) {
      const reporter = new FakeReporter();
      const picker = new FakePicker(async () => ({ kind: 'cancelled' }), async () => result);
      await expect(capturePhoto({ picker, reporter })).resolves.toEqual(result);
      expect(reporter.reports).toHaveLength(0);
    }
  });
  test('예상하지 못한 실패는 failed로 바꾸고 capture-photo로 한 번 보고한다(AC-005)', async () => {
    const reporter = new FakeReporter();
    const error = new Error('camera crashed');
    const picker = new FakePicker(async () => ({ kind: 'cancelled' }), async () => Promise.reject(error));
    await expect(capturePhoto({ picker, reporter })).resolves.toEqual({ kind: 'failed' });
    expect(reporter.reports).toEqual([{ error, context: { feature: 'capture-photo' } }]);
  });
});
