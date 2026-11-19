import { capturePhoto, createPhotoExporter, loadThemeId, pickPhoto, saveThemeId, type Clock, type Photo } from '../application';
import { BundledAtlas, ExpoPhotoLibrary, ExpoPhotoPicker, ExpoSharer, FileThemeStore, SkiaPhotoRenderer, initSentry } from '../infrastructure';

// 구현 조립(composition root). 화면 경로 파일(src/app)만 이 파일을 쓴다.

const systemClock: Clock = {
  today: () => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  },
};

const reporter = initSentry({ dsn: process.env.EXPO_PUBLIC_SENTRY_DSN, isDev: __DEV__ });
const picker = new ExpoPhotoPicker();
const themeStore = new FileThemeStore();

export const container = {
  clock: systemClock,
  reporter,
  atlas: new BundledAtlas(),
  pick: () => pickPhoto({ picker, reporter }),
  capture: () => capturePhoto({ picker, reporter }),
  loadTheme: () => loadThemeId({ store: themeStore, reporter }),
  saveTheme: (themeId: string) => saveThemeId({ store: themeStore, reporter }, themeId),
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
