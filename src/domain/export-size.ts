// 저장 결과 크기(REQ-007, PRD A-4). 원본 크기를 쓰되 긴 변이 maxEdge를 넘으면 비율을 지켜 줄인다.

export const MAX_EXPORT_EDGE = 4096;
export const EXPORT_JPEG_QUALITY = 92;

export type Size = { readonly width: number; readonly height: number };

export function exportSize(source: Size, maxEdge: number = MAX_EXPORT_EDGE): Size {
  const { width, height } = source;
  if (!(width > 0 && height > 0)) throw new Error(`invalid image size: ${width}x${height}`);
  const long = Math.max(width, height);
  if (long <= maxEdge) return { width, height };
  const scale = maxEdge / long;
  return width >= height
    ? { width: maxEdge, height: Math.max(1, Math.round(height * scale)) }
    : { width: Math.max(1, Math.round(width * scale)), height: maxEdge };
}

/** 편집 화면 미리보기·썸네일용 크기(more-presets REQ-002). 폰 화면 폭(약 1200px)보다 조금 크게 둔다 */
export const MAX_PREVIEW_EDGE = 1600;

export function previewSize(source: Size): Size {
  return exportSize(source, MAX_PREVIEW_EDGE);
}
