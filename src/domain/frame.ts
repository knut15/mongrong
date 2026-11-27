// 사진 프레임(edit-info-frames REQ-003~005). 미리보기와 저장이 같은 배치를 쓰도록 픽셀 배치를 여기서 계산한다.

import { modelName, settingsLine, type CameraInfo } from './camera';
import { parseExifDate } from './date-stamp';
import type { Size } from './export-size';

export type FrameStyle = 'none' | 'camera' | 'wide' | 'strip';

export const FRAME_STYLES: readonly FrameStyle[] = ['none', 'camera', 'wide', 'strip'];

export type Box = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };

export type FrameLayout = {
  /** 프레임까지 포함한 결과 크기 */
  readonly size: Size;
  /** 사진이 보이는 자리 */
  readonly photo: Box;
  /** 원본 전체가 놓이는 자리. 와이드는 photo보다 커서 바깥이 잘린다 */
  readonly image: Box;
  /** 카메라 프레임의 글자 자리(아래 여백). 그 밖의 프레임은 null */
  readonly caption: Box | null;
  /** 정보 띠 프레임의 띠 자리(사진 아래쪽 안). 그 밖의 프레임은 null */
  readonly band: Box | null;
};

/** 카메라 프레임: 둘레 여백과 아래 여백(사진 폭 대비) */
export const CAMERA_MARGIN = 0.03;
export const CAMERA_BOTTOM = 0.13;
/** 와이드 프레임: 16:9로 자르고 위아래 여백(사진 폭 대비) */
export const WIDE_ASPECT = 16 / 9;
export const WIDE_BAR = 0.22;
/** 정보 띠 프레임: 띠 높이(사진의 짧은 변 대비). 선·글자·여백은 띠 높이 대비 */
export const STRIP_BAND = 0.16;
const STRIP_LINE_AT = 0.55;
const STRIP_TEXT_SIZE = 0.15;
const STRIP_TEXT_BASELINE = 0.8;
const STRIP_MARGIN = 0.3125;

/** offset(−100..100): 남는 길이 안에서 보이는 부분의 위치. −100이면 원본의 위·왼쪽 끝이 보인다 */
function cover(source: Size, box: Box, offset: number): Box {
  const scale = Math.max(box.width / source.width, box.height / source.height);
  const width = source.width * scale;
  const height = source.height * scale;
  const t = 1 + (Number.isFinite(offset) ? Math.min(100, Math.max(-100, offset)) : 0) / 100;
  return { x: box.x + ((box.width - width) / 2) * t, y: box.y + ((box.height - height) / 2) * t, width, height };
}

/** photo: 사진을 그릴 크기(저장이면 exportSize 결과, 미리보기면 원본 비율의 아무 크기) */
export function frameLayout(frame: FrameStyle, photo: Size, wideOffset = 0): FrameLayout {
  const { width: w, height: h } = photo;
  if (frame === 'camera') {
    const m = Math.round(w * CAMERA_MARGIN);
    const bottom = Math.round(w * CAMERA_BOTTOM);
    const rect = { x: m, y: m, width: w, height: h };
    return { size: { width: w + m * 2, height: h + m + bottom }, photo: rect, image: rect, caption: { x: 0, y: m + h, width: w + m * 2, height: bottom }, band: null };
  }
  if (frame === 'wide') {
    const ph = Math.round(w / WIDE_ASPECT);
    const bar = Math.round(w * WIDE_BAR);
    const rect = { x: 0, y: bar, width: w, height: ph };
    return { size: { width: w, height: ph + bar * 2 }, photo: rect, image: cover(photo, rect, wideOffset), caption: null, band: null };
  }
  const rect = { x: 0, y: 0, width: w, height: h };
  if (frame === 'strip') {
    // 짧은 변 기준: 가로 사진에서 띠가 사진 높이를 많이 먹지 않게 한다
    const bandHeight = Math.round(Math.min(w, h) * STRIP_BAND);
    return { size: photo, photo: rect, image: rect, caption: null, band: { x: 0, y: h - bandHeight, width: w, height: bandHeight } };
  }
  return { size: photo, photo: rect, image: rect, caption: null, band: null };
}

/** 와이드 프레임에서 사진을 옮길 수 있는 방향과 길이(photo 크기 단위). 옮길 곳이 없으면 null(toy-macro-lens-wide REQ-001) */
export function wideSlack(photo: Size): { readonly axis: 'vertical' | 'horizontal'; readonly length: number } | null {
  const l = frameLayout('wide', photo);
  const v = l.image.height - l.photo.height;
  const h = l.image.width - l.photo.width;
  if (v >= 1) return { axis: 'vertical', length: v };
  return h >= 1 ? { axis: 'horizontal', length: h } : null;
}

/** 프레임까지 포함한 결과를 상자 안에 맞춘 배치(contain). 미리보기와 그 위에 겹치는 조작(접사 패드, 와이드 끌기)이 함께 쓴다 */
export function fitFrame(frame: FrameStyle, photo: Size, box: Size, wideOffset = 0): { readonly layout: FrameLayout; readonly origin: { readonly x: number; readonly y: number } } {
  const unit = frameLayout(frame, photo);
  const scale = Math.min(box.width / unit.size.width, box.height / unit.size.height);
  const layout = frameLayout(frame, { width: photo.width * scale, height: photo.height * scale }, wideOffset);
  return { layout, origin: { x: (box.width - layout.size.width) / 2, y: (box.height - layout.size.height) / 2 } };
}

export type FrameCaption = {
  /** 첫 줄 앞부분(가는 글자). 예: "Shot on " 또는 날짜 */
  readonly lead: string;
  /** 첫 줄 뒷부분(굵은 글자). 예: 카메라 모델 */
  readonly strong: string | null;
  /** 둘째 줄. 예: "24mm  f/1.8  1/120s  ISO 64" */
  readonly detail: string | null;
};

/**
 * 카메라 프레임 글자(REQ-004, frame-caption-exif REQ-001). 모델이 있으면 "Shot on 모델", 없으면 촬영 날짜를 첫 줄에 쓰고,
 * 노출 정보(초점거리·조리개·셔터·ISO)는 있으면 둘째 줄에 쓴다. 첫 줄도 둘째 줄도 없으면 null
 */
export function frameCaption(camera: CameraInfo | null, exifDate: string | null): FrameCaption | null {
  const model = camera ? modelName(camera) : null;
  const detail = camera ? (settingsLine(camera)?.split(' · ').join('  ') ?? null) : null;
  if (model) return { lead: 'Shot on ', strong: model, detail };
  const date = exifDate?.match(/^(\d{4}):(\d{2}):(\d{2})/);
  if (date) return { lead: `${date[1]}.${date[2]}.${date[3]}`, strong: null, detail };
  return detail ? { lead: detail, strong: null, detail: null } : null;
}

export type CaptionPlacement = { readonly titleSize: number; readonly titleBaseline: number; readonly detailSize: number; readonly detailBaseline: number };

/** 글자 크기와 줄 위치. 한 줄이면 가운데, 두 줄이면 위아래로 나눈다 */
export function captionPlacement(box: Box, hasDetail: boolean): CaptionPlacement {
  const titleSize = box.height * 0.2;
  const detailSize = box.height * 0.12;
  return hasDetail
    ? { titleSize, titleBaseline: box.y + box.height * 0.46, detailSize, detailBaseline: box.y + box.height * 0.72 }
    : { titleSize, titleBaseline: box.y + box.height * 0.57, detailSize, detailBaseline: box.y + box.height * 0.57 };
}

/**
 * 정보 띠 글자(frame-strip REQ-001): "모델 · 24 mm  /  2026.10.03". 초점거리는 35mm 환산값 우선.
 * 없는 항목은 구분자와 함께 빼고, 모두 없으면 null(띠를 그리지 않는다)
 */
export function stripCaption(camera: CameraInfo | null, exifDate: string | null): string | null {
  const focal = camera ? (camera.focalLength35 ?? camera.focalLength) : null;
  const lens = [camera ? modelName(camera) : null, focal ? `${Math.round(focal)} mm` : null].filter(Boolean).join(' · ');
  const date = parseExifDate(exifDate);
  const two = (n: number) => String(n).padStart(2, '0');
  const parts = [lens, date ? `${date.year}.${two(date.month)}.${two(date.day)}` : ''].filter(Boolean);
  return parts.length ? parts.join('  /  ') : null;
}

export type StripPlacement = { readonly lineY: number; readonly left: number; readonly right: number; readonly textSize: number; readonly textBaseline: number };

/** 띠 안의 가는 선 높이와 좌우 끝, 글자 크기와 기준선 */
export function stripPlacement(band: Box): StripPlacement {
  const margin = band.height * STRIP_MARGIN;
  return {
    lineY: band.y + band.height * STRIP_LINE_AT,
    left: band.x + margin,
    right: band.x + band.width - margin,
    textSize: band.height * STRIP_TEXT_SIZE,
    textBaseline: band.y + band.height * STRIP_TEXT_BASELINE,
  };
}
