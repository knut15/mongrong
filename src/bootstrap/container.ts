import { capturePhoto, createPhotoExporter, loadReportingEnabled, loadThemeId, pickPhoto, saveReportingEnabled, saveThemeId, type Clock, type ErrorContext, type Photo } from '../application';
import { BundledAtlas, ExpoPhotoLibrary, ExpoPhotoPicker, ExpoSharer, FileReportingStore, FileThemeStore, SkiaPhotoRenderer, sentryReporter, setReporting } from '../infrastructure';

// 구현 조립(composition root). 화면 경로 파일(src/app)만 이 파일을 쓴다.

const systemClock: Clock = {
  today: () => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  },
};

// Sentry는 모듈을 불러올 때 시작하지 않는다: 저장된 선택을 읽은 뒤 reporting.load가 시작한다
const sentryEnv = { dsn: process.env.EXPO_PUBLIC_SENTRY_DSN, isDev: __DEV__ };
const reporter = sentryReporter;
const picker = new ExpoPhotoPicker();
const themeStore = new FileThemeStore();
const reportingStore = new FileReportingStore();

export const container = {
  clock: systemClock,
  reporter,
  atlas: new BundledAtlas(),
  pick: () => pickPhoto({ picker, reporter }),
  capture: () => capturePhoto({ picker, reporter }),
  loadTheme: () => loadThemeId({ store: themeStore, reporter }),
  saveTheme: (themeId: string) => saveThemeId({ store: themeStore, reporter }, themeId),
  reporting: {
    /** 저장된 선택을 읽어 적용하고 돌려준다 */
    load: async () => {
      // 읽기 실패는 Sentry를 시작한 뒤에 보고한다(init 전 보고는 SDK가 버린다)
      const failures: [unknown, ErrorContext][] = [];
      const on = await loadReportingEnabled({ store: reportingStore, reporter: { report: (e, c) => failures.push([e, c]) } });
      setReporting(sentryEnv, on);
      for (const [e, c] of failures) reporter.report(e, c);
      return on;
    },
    /** 즉시 적용하고 저장한다. 저장에 실패하면 false */
    set: (on: boolean) => {
      setReporting(sentryEnv, on);
      return saveReportingEnabled({ store: reportingStore, reporter }, on);
    },
  },
  exporter: createPhotoExporter({
    renderer: new SkiaPhotoRenderer(),
    library: new ExpoPhotoLibrary(),
    sharer: new ExpoSharer(),
    reporter,
    clock: systemClock,
  }),
};

/** 첫 화면에서 고른 사진을 편집 화면에 넘긴다. 파일 주소가 화면 주소(라우트 매개변수)와 Sentry 이동 기록에 남지 않게 메모리에 둔다 */
let currentPhoto: Photo | null = null;
export const photoSession = {
  set: (photo: Photo) => {
    currentPhoto = photo;
  },
  get: () => currentPhoto,
};
