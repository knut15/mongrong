import {
  BlurStyle,
  ClipOp,
  FilterMode,
  ImageFormat,
  MipmapMode,
  Skia,
  TileMode,
  type SkCanvas,
  type SkImage,
  type SkRuntimeEffect,
} from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';

import type { PhotoRenderer, RenderRequest } from '../../application';
import { EXPORT_JPEG_QUALITY, ORIGINAL_SETTINGS, previewSize, type EditSettings } from '../../domain';
import { STAMP_COLOR, dateStampRects } from './date-stamp-geometry';
import { filmShaderSource } from './film-shader';
import { filmUniforms, flattenUniforms, type Rect } from './uniforms';

// 미리보기와 저장이 같은 drawFilm으로 그린다. 그래서 화면에서 본 결과와 저장 결과가 같다.

let effect: SkRuntimeEffect | null = null;
export function filmEffect(): SkRuntimeEffect {
  effect ??= Skia.RuntimeEffect.Make(filmShaderSource);
  if (!effect) throw new Error('film shader failed to compile');
  return effect;
}

export type FilmDrawing = {
  readonly image: SkImage;
  readonly settings: EditSettings;
  readonly grainSeed: number;
  readonly stamp: string | null;
  /** 사진을 그릴 자리 */
  readonly rect: Rect;
};

export function drawFilm(canvas: SkCanvas, d: FilmDrawing): void {
  const { rect, image } = d;
  const m = Skia.Matrix();
  m.translate(rect.x, rect.y);
  m.scale(rect.width / image.width(), rect.height / image.height());
  const child = image.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, m);
  const paint = Skia.Paint();
  paint.setShader(filmEffect().makeShaderWithChildren(flattenUniforms(filmUniforms(d.settings, d.grainSeed, rect)), [child]));
  canvas.drawRect(Skia.XYWHRect(rect.x, rect.y, rect.width, rect.height), paint);

  if (d.stamp) {
    const stampPaint = Skia.Paint();
    stampPaint.setColor(Skia.Color(`rgba(${STAMP_COLOR.slice(0, 3).map((v) => Math.round(v * 255)).join(',')},${STAMP_COLOR[3]})`));
    const glow = stampPaint.copy();
    glow.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, Math.max(1, rect.height * 0.004), true));
    for (const r of dateStampRects(d.stamp, rect)) {
      const sk = Skia.XYWHRect(r.x, r.y, r.width, r.height);
      canvas.drawRect(sk, glow);
      canvas.drawRect(sk, stampPaint);
    }
  }
}

/**
 * 좌우 원본 비교(compare-gauge REQ-001). 전체를 지금 설정으로 그린 뒤 왼쪽 split(0..1, 그리는 영역 폭 기준)만
 * 잘라 원본 설정으로 덧그린다. 저장 경로는 이 함수를 쓰지 않는다.
 */
export function drawFilmSplit(canvas: SkCanvas, d: FilmDrawing, split: number, area: { width: number; height: number }): void {
  drawFilm(canvas, d);
  const cut = Math.min(1, Math.max(0, split)) * area.width;
  if (cut <= 0) return;
  canvas.save();
  canvas.clipRect(Skia.XYWHRect(0, 0, cut, area.height), ClipOp.Intersect, true);
  drawFilm(canvas, { ...d, settings: ORIGINAL_SETTINGS, stamp: null });
  canvas.restore();
}

export async function loadImage(uri: string): Promise<SkImage> {
  const image = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(uri));
  if (!image) throw new Error('image decode failed');
  return image;
}

/** 미리보기용: 긴 변 최대 1600px로 한 번 줄여 둔다(more-presets REQ-002). 저장은 loadImage(원본)를 쓴다 */
export async function loadPreviewImage(uri: string): Promise<SkImage> {
  const image = await loadImage(uri);
  const size = previewSize({ width: image.width(), height: image.height() });
  if (size.width === image.width() && size.height === image.height()) return image;
  const surface = Skia.Surface.MakeOffscreen(size.width, size.height) ?? Skia.Surface.Make(size.width, size.height);
  if (!surface) return image;
  const paint = Skia.Paint();
  surface.getCanvas().drawImageRect(image, Skia.XYWHRect(0, 0, image.width(), image.height()), Skia.XYWHRect(0, 0, size.width, size.height), paint);
  surface.flush();
  // GPU 표면의 그림은 그 표면에 묶여 있어 화면 Canvas에서 쓰려면 일반 이미지로 옮긴다
  const small = surface.makeImageSnapshot().makeNonTextureImage();
  if (!small) return image; // 옮기지 못하면 원본으로 그린다(느릴 뿐 결과는 같다)
  image.dispose();
  return small;
}

export class SkiaPhotoRenderer implements PhotoRenderer {
  async render(request: RenderRequest): Promise<{ uri: string }> {
    const { width, height } = request.size;
    const image = await loadImage(request.photo.uri);
    const surface = Skia.Surface.MakeOffscreen(width, height) ?? Skia.Surface.Make(width, height);
    if (!surface) throw new Error(`surface ${width}x${height} failed`);
    drawFilm(surface.getCanvas(), {
      image,
      settings: request.settings,
      grainSeed: request.grainSeed,
      stamp: request.stamp,
      rect: { x: 0, y: 0, width, height },
    });
    surface.flush();
    const bytes = surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, EXPORT_JPEG_QUALITY);
    if (!bytes.length) throw new Error('jpeg encode failed');
    const file = new File(Paths.cache, `mongrong-${request.photo.id.replace(/[^A-Za-z0-9_-]/g, '')}-${bytes.length}.jpg`);
    // write는 Promise다. 다 쓰기 전에 주소를 넘기면 저장·공유가 빈 파일을 읽을 수 있다(리뷰 R-1)
    await file.write(bytes);
    return { uri: file.uri };
  }
}
