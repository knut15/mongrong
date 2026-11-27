import type { CalendarDate, CameraInfo, EditSettings, GeoPoint, Place, Size } from '../domain';

// 유스케이스가 소유한 포트. 구현은 infrastructure에 있고 bootstrap이 주입한다.

/** 앱 안에서 쓰는 사진. uri는 기기 안 파일 주소이며 에러 보고에 넣지 않는다 */
export type Photo = {
  readonly id: string;
  readonly uri: string;
  readonly size: Size;
  /** EXIF DateTimeOriginal 원문. 없으면 null */
  readonly exifDate: string | null;
  /** EXIF GPS 위치(photo-map). 없으면 null. 기기 밖으로 보내거나 보고하지 않는다 */
  readonly location: GeoPoint | null;
  /** EXIF 카메라·촬영 설정(photo-info). 없으면 null. 기기 밖으로 보내거나 보고하지 않는다 */
  readonly camera: CameraInfo | null;
};

/** unavailable: 카메라가 없는 기기(시뮬레이터 등). 사용자 잘못도 앱 오류도 아니라 보고하지 않는다 */
export type PickResult = { kind: 'picked'; photo: Photo } | { kind: 'cancelled' } | { kind: 'denied' } | { kind: 'unavailable' };

export interface PhotoPicker {
  /** 권한 거부·취소는 결과로, 그 밖의 실패는 예외로 알린다 */
  pick(): Promise<PickResult>;
  /** 카메라로 찍는다(camera-capture). 결과 규칙은 pick과 같고, 카메라가 없으면 unavailable */
  capture(): Promise<PickResult>;
}

export type RenderRequest = {
  readonly photo: Photo;
  readonly settings: EditSettings;
  readonly size: Size;
  /** 날짜 각인 문자열. 각인을 끄면 null */
  readonly stamp: string | null;
  readonly grainSeed: number;
};

export interface PhotoRenderer {
  /** 결과 JPEG를 앱 캐시에 쓰고 그 주소를 돌려준다 */
  render(request: RenderRequest): Promise<{ uri: string }>;
}

export interface PhotoLibrary {
  save(fileUri: string): Promise<'saved' | 'denied'>;
}

export interface Sharer {
  share(fileUri: string): Promise<'shared' | 'cancelled'>;
}

export type ErrorLevel = 'warning' | 'error' | 'fatal';
export type ErrorContext = {
  /** 기능 이름. 예: pick-photo, save-photo */
  readonly feature: string;
  readonly level?: ErrorLevel;
};

export interface ErrorReporter {
  report(error: unknown, context: ErrorContext): void;
}

export interface Clock {
  today(): CalendarDate;
}

/** 고른 색 테마를 기기에 보관한다(themes REQ-003). 값의 뜻(어떤 테마인지)은 화면이 판단한다 */
export interface ThemeStore {
  /** 저장된 값. 없으면 null */
  load(): Promise<string | null>;
  save(themeId: string): Promise<void>;
}

/** 오류 보고를 보낼지 고른 값을 기기에 보관한다(crash-report-toggle REQ-001) */
export interface ReportingPreferenceStore {
  /** 저장된 값. 없으면 null */
  load(): Promise<boolean | null>;
  save(enabled: boolean): Promise<void>;
}

/** 점 지도용 육지·도시 데이터(photo-map). 앱에 넣은 데이터만 쓰고 인터넷을 쓰지 않는다 */
export interface Atlas {
  isLand(point: GeoPoint): boolean;
  places(): readonly Place[];
  /** 위치가 든 한국 행정동 이름(photo-info REQ-001). 예: "경기 남양주시 와부읍". 경계 밖(해외·바다)이면 null */
  regionAt(point: GeoPoint): string | null;
}
