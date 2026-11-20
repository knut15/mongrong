// 촬영 정보(photo-info REQ-002). EXIF 원래 값을 받아 정리하고 화면 문구를 만든다.

export type CameraInfo = {
  readonly make: string | null;
  readonly model: string | null;
  readonly lens: string | null;
  /** 35mm 환산 초점거리(mm) */
  readonly focalLength35: number | null;
  /** 실제 초점거리(mm). 환산 값이 없을 때만 쓴다 */
  readonly focalLength: number | null;
  readonly fNumber: number | null;
  /** 셔터 속도(초) */
  readonly exposureTime: number | null;
  readonly iso: number | null;
};

/** EXIF 키 이름 그대로의 원래 값 */
export type RawCameraExif = {
  Make?: unknown;
  Model?: unknown;
  LensModel?: unknown;
  FocalLenIn35mmFilm?: unknown;
  FocalLength?: unknown;
  FNumber?: unknown;
  ExposureTime?: unknown;
  ISOSpeedRatings?: unknown;
};

/** 원래 값을 정리한다. 쓸 수 있는 값이 하나도 없으면 null */
export function toCameraInfo(raw: RawCameraExif): CameraInfo | null {
  const info: CameraInfo = {
    make: text(raw.Make),
    model: text(raw.Model),
    lens: text(raw.LensModel),
    focalLength35: positive(raw.FocalLenIn35mmFilm),
    focalLength: positive(raw.FocalLength),
    fNumber: positive(raw.FNumber),
    exposureTime: positive(raw.ExposureTime),
    iso: positive(Array.isArray(raw.ISOSpeedRatings) ? raw.ISOSpeedRatings[0] : raw.ISOSpeedRatings),
  };
  return Object.values(info).some((v) => v !== null) ? info : null;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

function positive(value: unknown): number | null {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null;
}

/** 예: "Apple iPhone 15 Pro". 모델 이름에 제조사가 들어 있으면 반복하지 않는다 */
export function cameraLine({ make, model }: CameraInfo): string | null {
  if (!model) return make;
  if (!make || model.toLowerCase().includes(make.toLowerCase())) return model;
  return `${make} ${model}`;
}

/**
 * 카메라 모델 이름(frame-caption-exif REQ-001). Model이 없으면 아이폰 렌즈 설명("iPhone 15 Pro back triple camera …")의
 * 앞부분, 그것도 없으면 제조사. 아무것도 없으면 null
 */
export function modelName({ make, model, lens }: CameraInfo): string | null {
  if (model) return model;
  const fromLens = lens?.match(/^(.+?)\s+(?:back|front)\b/i)?.[1];
  return fromLens ?? make;
}

/** 렌즈 이름. 모델 이름이 들어 있는 기본 렌즈 설명(예: "iPhone 15 Pro back camera …")은 뺀다 */
export function lensLine({ model, lens }: CameraInfo): string | null {
  if (!lens) return null;
  if (model && lens.toLowerCase().includes(model.toLowerCase())) return null;
  return lens;
}

/** 예: "24mm · f/1.8 · 1/120s · ISO 64" */
export function settingsLine(info: CameraInfo): string | null {
  const focal = info.focalLength35 ?? info.focalLength;
  const parts = [
    focal ? `${Math.round(focal)}mm` : null,
    info.fNumber ? formatAperture(info.fNumber) : null,
    info.exposureTime ? formatShutter(info.exposureTime) : null,
    info.iso ? `ISO ${Math.round(info.iso)}` : null,
  ].filter((p): p is string => p !== null);
  return parts.length ? parts.join(' · ') : null;
}

/** 예: 1.78 → "f/1.8", 2 → "f/2" */
export function formatAperture(f: number): string {
  return `f/${Number(f.toFixed(1))}`;
}

/** 1초 미만은 "1/120s", 이상은 "2s"·"1.5s" */
export function formatShutter(seconds: number): string {
  if (seconds >= 1) return `${Number(seconds.toFixed(1))}s`;
  return `1/${Math.round(1 / seconds)}s`;
}

/** EXIF 촬영 시각 "2026:10:03 15:20:00" → "2026.10.03 15:20". 형식이 다르면 null */
export function formatTakenAt(exifDate: string | null): string | null {
  const m = exifDate?.match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2})/);
  return m ? `${m[1]}.${m[2]}.${m[3]} ${m[4]}:${m[5]}` : null;
}
