// Sentry 정리 함수·어댑터·초기화(TASK-005, AC-017~AC-019).
// jest.mock은 babel-jest가 import보다 먼저 실행되도록 끌어올린다
import { sentryOptions } from '../../src/infrastructure/sentry/init';
import { scrubBreadcrumb, scrubEvent } from '../../src/infrastructure/sentry/scrub';
import { SentryErrorReporter } from '../../src/infrastructure/sentry/sentry-reporter';

const mockInit = jest.fn();
const mockClose = jest.fn(() => Promise.resolve());
jest.mock('@sentry/react-native', () => ({
  init: (o: unknown) => mockInit(o),
  close: () => mockClose(),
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
});

describe('보고 켜고 끄기(crash-report-toggle AC-003, AC-004)', () => {
  const env = { dsn: 'https://public@o1.ingest.sentry.io/1', isDev: false };
  // 모듈 상태(켜짐·init 여부)가 테스트마다 새로 시작하게 모듈을 다시 불러온다
  const fresh = () => {
    mockInit.mockClear();
    mockClose.mockClear();
    let mod!: typeof import('../../src/infrastructure/sentry/init');
    jest.isolateModules(() => {
      mod = jest.requireActual('../../src/infrastructure/sentry/init');
    });
    return mod;
  };

  test('켠 뒤 끄면 beforeSend·beforeSendTransaction이 null, 다시 켜면 정리된 이벤트(AC-003)', () => {
    const m = fresh();
    m.setReporting(env, true);
    const o = mockInit.mock.calls[0][0];
    expect(o.beforeSend({ message: 'a@b.co' }, {})).toMatchObject({ message: '[email]' });
    m.setReporting(env, false);
    expect(o.beforeSend({ message: 'x' }, {})).toBeNull();
    expect(o.beforeSendTransaction({ type: 'transaction' }, {})).toBeNull();
    m.setReporting(env, true);
    const again = mockInit.mock.calls[1][0];
    expect(again.beforeSend({ message: 'a@b.co' }, {})).toMatchObject({ message: '[email]' });
    expect(again.beforeSendTransaction({ type: 'transaction' }, {})).toMatchObject({ type: 'transaction' });
  });

  test('끄면 Sentry.close로 네이티브 SDK까지 닫고(세션·충돌·대기 보고 중단), 다시 켜면 새로 init한다(AC-003)', () => {
    const m = fresh();
    m.setReporting(env, true);
    m.setReporting(env, false);
    m.setReporting(env, false);
    expect(mockClose).toHaveBeenCalledTimes(1);
    m.setReporting(env, true);
    expect(mockInit).toHaveBeenCalledTimes(2);
  });

  test('끔으로 시작하면 init하지 않고, 이후 켜면 그때 한 번만 부른다(AC-004)', () => {
    const m = fresh();
    m.setReporting(env, false);
    expect(mockInit).not.toHaveBeenCalled();
    expect(mockClose).not.toHaveBeenCalled();
    m.setReporting(env, true);
    m.setReporting(env, true);
    expect(mockInit).toHaveBeenCalledTimes(1);
  });

  test('DSN이 없으면 켜도 보내지 않는 채로 init한다(AC-019)', () => {
    const m = fresh();
    m.setReporting({ dsn: undefined, isDev: true }, true);
    expect(mockInit.mock.calls[0][0]).toMatchObject({ enabled: false, sendDefaultPii: false });
  });
});
