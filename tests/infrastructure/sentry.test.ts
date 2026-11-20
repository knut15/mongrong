// Sentry 정리 함수·어댑터·초기화(TASK-005, AC-017~AC-019).
// jest.mock은 babel-jest가 import보다 먼저 실행되도록 끌어올린다
import { initSentry, sentryOptions } from '../../src/infrastructure/sentry/init';
import { scrubBreadcrumb, scrubEvent } from '../../src/infrastructure/sentry/scrub';
import { SentryErrorReporter } from '../../src/infrastructure/sentry/sentry-reporter';

const mockInit = jest.fn();
jest.mock('@sentry/react-native', () => ({
  init: (o: unknown) => mockInit(o),
  wrap: (c: unknown) => c,
  captureException: jest.fn(),
}));

test('사진 위치(photo-map AC-002)는 보고에 남지 않는다', () => {
  const out = scrubEvent({ server_name: 'phone', extra: { photo: { location: { latitude: 33.4996, longitude: 126.5312 } }, latitude: 33.4996, place: 'ok' } });
  const text = JSON.stringify(out);
  expect(text).not.toContain('33.4996');
  expect(text).not.toContain('126.5312');
});

test('스택 프레임 파일 이름은 남기고, 프레임 밖 사진 파일 이름은 지운다(sentry-connect AC-003)', () => {
  const event = {
    server_name: 'x',
    exception: { values: [{ stacktrace: { frames: [{ filename: 'app:///main.jsbundle', abs_path: 'app:///main.jsbundle', lineno: 1, colno: 1137601, in_app: true }] } }] },
    extra: { fileName: 'IMG_0001.JPG' },
  };
  const out = scrubEvent(event);
  expect(out.exception.values[0].stacktrace.frames[0]).toMatchObject({ filename: 'app:///main.jsbundle', abs_path: 'app:///main.jsbundle' });
  expect(JSON.stringify(out)).not.toContain('IMG_0001');
});

describe('scrubEvent(AC-018)', () => {
  const event = {
    message: 'decode failed for file:///var/mobile/Containers/Data/Application/AB/tmp/IMG_0001.JPG from kim@example.com',
    user: { id: 7, email: 'kim@example.com', ip_address: '10.1.2.3' },
    server_name: 'Kims-iPhone',
    request: { url: 'file:///x' },
    tags: { feature: 'save-photo', location: '37.5,127.0' },
    contexts: { device: { name: "Kim's iPhone", model: 'iPhone18,1' }, os: { name: 'iOS' } },
    extra: { exif: { GPSLatitude: 37.5 }, uri: 'ph://ABC', note: 'path /private/var/mobile/Media/DCIM/100APPLE/IMG_1.HEIC' },
    exception: { values: [{ stacktrace: { frames: [{ filename: 'app:///src/application/export-photo.ts', lineno: 40 }] } }] },
  };
  const out = scrubEvent(event);
  const text = JSON.stringify(out);

  test('파일 주소·EXIF·GPS·이메일·IP·기기 이름이 남지 않는다', () => {
    for (const leaked of ['file:///', 'IMG_0001', 'IMG_1.HEIC', 'ph://', 'kim@example.com', '10.1.2.3', 'Kims-iPhone', "Kim's iPhone", '37.5', 'GPSLatitude']) {
      expect(text).not.toContain(leaked);
    }
    expect(out.request).toBeUndefined();
  });
  test('feature 태그, 내부 사용자 ID, 기기 모델, OS는 남는다', () => {
    expect(out.tags.feature).toBe('save-photo');
    expect(out.user).toEqual({ id: '7' });
    expect(out.contexts.device.model).toBe('iPhone18,1');
    expect(out.contexts.os).toEqual({ name: 'iOS' });
  });
  test('브레드크럼 메시지·데이터도 정리한다', () => {
    const c = scrubBreadcrumb({ message: 'open file:///tmp/a.jpg', data: { uri: 'ph://1', to: '/edit' } });
    expect(c).toEqual({ message: 'open [file]', data: { uri: '[filtered]', to: '/edit' } });
  });
});

describe('SentryErrorReporter(AC-017)', () => {
  test('기능 이름을 feature 태그로, 기본 수준 error로 보낸다', () => {
    const captureException = jest.fn(() => 'id');
    const error = new Error('x');
    new SentryErrorReporter({ captureException }).report(error, { feature: 'save-photo' });
    expect(captureException).toHaveBeenCalledWith(error, { level: 'error', tags: { feature: 'save-photo' } });
  });
});

describe('초기화(AC-019)', () => {
  test('DSN이 없거나 빈 값이면 enabled:false', () => {
    expect(sentryOptions({ dsn: undefined, isDev: true })).toMatchObject({ enabled: false, dsn: undefined });
    expect(sentryOptions({ dsn: '  ', isDev: true })).toMatchObject({ enabled: false, dsn: undefined });
  });
  test('DSN이 있으면 켜고, 개인정보 기본 수집을 끄고, 정리 함수를 건다', () => {
    const o = sentryOptions({ dsn: 'https://public@o1.ingest.sentry.io/1', isDev: false });
    expect(o).toMatchObject({ enabled: true, sendDefaultPii: false, tracesSampleRate: 0.1 });
    const ev = o.beforeSend!({ type: undefined, message: 'a@b.co' }, {});
    expect(ev).toMatchObject({ message: '[email]' });
  });
  test('initSentry는 한 번만 init하고 같은 리포터를 돌려준다', () => {
    const a = initSentry({ dsn: undefined, isDev: true });
    const b = initSentry({ dsn: undefined, isDev: true });
    expect(a).toBe(b);
    expect(mockInit).toHaveBeenCalledTimes(1);
    expect(mockInit.mock.calls[0][0]).toMatchObject({ enabled: false, sendDefaultPii: false });
  });
});
