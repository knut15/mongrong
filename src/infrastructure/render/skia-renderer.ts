import {
  BlurStyle,
  ClipOp,
  FilterMode,
  ImageFormat,
  MipmapMode,
  PaintStyle,
  Skia,
  TileMode,
  matchFont,
  type SkCanvas,
  type SkFont,
  type SkImage,
  type SkRuntimeEffect,
} from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';

import type { PhotoRenderer, RenderRequest } from '../../application';
import { EXPORT_JPEG_QUALITY, ORIGINAL_SETTINGS, blurShare, captionPlacement, frameCaption, frameLayout, previewSize, stripCaption, stripPlacement, type EditSettings, type FrameCaption, type FrameLayout } from '../../domain';
import { STAMP_COLOR, dateStampRects } from './date-stamp-geometry';
import { filmShaderSource } from './film-shader';
import { FRAME_FONT_FAMILY, FRAME_INK, FRAME_INK_MUTED, FRAME_PAPER, FRAME_PAPER_BLACK, FRAME_WEIGHT, STRIP_FONT_FAMILY, STRIP_INK, STRIP_LINE_ALPHA, STRIP_SHADE_ALPHA } from './frame-style';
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
  /** 원본 전체가 놓일 자리. 없으면 rect. rect보다 크면 바깥이 잘린다(와이드 프레임) */
  readonly imageRect?: Rect;
  /** 흐리게 만들어 둔 같은 사진(makeBlurred). 흐림이 없으면 null이고 원본을 대신 넘긴다 */
  readonly blurred?: SkImage | null;
  /** 날짜 각인을 오른쪽 아래에 놓을 자리. 없으면 rect. 정보 띠가 있으면 띠 위까지로 줄인다 */
  readonly stampArea?: Rect;
};

export function drawFilm(canvas: SkCanvas, d: FilmDrawing): void {
  const { rect, image } = d;
  const place = d.imageRect ?? rect;
  // 원본과 흐린 이미지(크기가 다를 수 있다)를 같은 자리에 놓는다
  const placed = (img: SkImage) => {
    const m = Skia.Matrix();
    m.translate(place.x, place.y);
    m.scale(place.width / img.width(), place.height / img.height());
    return img.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, m);
  };
  const paint = Skia.Paint();
  paint.setShader(filmEffect().makeShaderWithChildren(flattenUniforms(filmUniforms(d.settings, d.grainSeed, rect)), [placed(image), placed(d.blurred ?? image)]));
  canvas.drawRect(Skia.XYWHRect(rect.x, rect.y, rect.width, rect.height), paint);

  if (d.stamp) {
    const stampPaint = Skia.Paint();
    stampPaint.setColor(Skia.Color(`rgba(${STAMP_COLOR.slice(0, 3).map((v) => Math.round(v * 255)).join(',')},${STAMP_COLOR[3]})`));
    const glow = stampPaint.copy();
    glow.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, Math.max(1, rect.height * 0.004), true));
    for (const r of dateStampRects(d.stamp, d.stampArea ?? rect)) {
      const sk = Skia.XYWHRect(r.x, r.y, r.width, r.height);
      canvas.drawRect(sk, glow);
      canvas.drawRect(sk, stampPaint);
    }
  }
}

export type FramedDrawing = Omit<FilmDrawing, 'rect' | 'imageRect'> & {
  readonly layout: FrameLayout;
  /** 결과 안에서 프레임 전체의 왼쪽 위 */
  readonly origin: { readonly x: number; readonly y: number };
  readonly caption: FrameCaption | null;
  /** 정보 띠 글자. layout.band가 있고 글자가 있을 때만 띠를 그린다 */
  readonly stripText?: string | null;
  /** 와이드 위치를 끄는 동안의 안내선 색. 잘려 나갈 부분을 옅게 보여 주고 남는 자리에 테두리를 그린다. 저장에는 쓰지 않는다 */
  readonly cropGuide?: string | null;
};

const GUIDE_GHOST_ALPHA = 0.35;
const GUIDE_LINE = 1.5;

const shift = (r: Rect, o: { x: number; y: number }): Rect => ({ x: r.x + o.x, y: r.y + o.y, width: r.width, height: r.height });

/** 프레임까지 그린다(edit-info-frames REQ-006). 흰 바탕 → 사진(drawFilm) → 카메라 글자. 미리보기와 저장이 함께 쓴다 */
export function drawFramed(canvas: SkCanvas, d: FramedDrawing): void {
  const { layout, origin } = d;
  const framed = layout.photo.width !== layout.size.width || layout.photo.height !== layout.size.height;
  if (framed) {
    const paper = Skia.Paint();
    paper.setColor(Skia.Color(d.settings.frame === 'wide' && d.settings.wideBackground === 'black' ? FRAME_PAPER_BLACK : FRAME_PAPER));
    canvas.drawRect(Skia.XYWHRect(origin.x, origin.y, layout.size.width, layout.size.height), paper);
  }
  const photo = shift(layout.photo, origin);
  const whole = shift(layout.image, origin);
  if (d.cropGuide) {
    const ghost = Skia.Paint();
    ghost.setAlphaf(GUIDE_GHOST_ALPHA);
    canvas.saveLayer(ghost);
    drawFilm(canvas, { ...d, stamp: null, rect: whole, imageRect: whole });
    canvas.restore();
  }
  const band = layout.band && d.stripText ? shift(layout.band, origin) : null;
  const stampArea = band ? { ...photo, height: band.y - photo.y } : undefined;
  drawFilm(canvas, { ...d, rect: photo, imageRect: whole, stampArea });
  if (d.cropGuide) {
    const line = Skia.Paint();
    line.setColor(Skia.Color(d.cropGuide));
    line.setStyle(PaintStyle.Stroke);
    line.setStrokeWidth(GUIDE_LINE);
    canvas.drawRect(Skia.XYWHRect(photo.x, photo.y, photo.width, photo.height), line);
  }
  if (layout.caption && d.caption) drawCaption(canvas, shift(layout.caption, origin), d.caption);
  if (band && d.stripText) drawStrip(canvas, band, d.stripText);
}

/** 정보 띠: 투명에서 검정으로 짙어지는 그라데이션 → 가는 흰 선 → 오른쪽 정렬 고정폭 글자 */
function drawStrip(canvas: SkCanvas, band: Rect, text: string): void {
  const place = stripPlacement(band);
  const shade = Skia.Paint();
  shade.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: band.y }, { x: 0, y: band.y + band.height }, [Skia.Color('rgba(0,0,0,0)'), Skia.Color(`rgba(0,0,0,${STRIP_SHADE_ALPHA})`)], null, TileMode.Clamp));
  canvas.drawRect(Skia.XYWHRect(band.x, band.y, band.width, band.height), shade);
  const line = Skia.Paint();
  line.setColor(Skia.Color(`rgba(255,255,255,${STRIP_LINE_ALPHA})`));
  canvas.drawRect(Skia.XYWHRect(place.left, place.lineY, place.right - place.left, Math.max(1, band.height * 0.01)), line);
  const font = matchFont({ fontFamily: STRIP_FONT_FAMILY, fontSize: place.textSize });
  const ink = Skia.Paint();
  ink.setColor(Skia.Color(STRIP_INK));
  canvas.drawText(text, place.right - advance(font, text), place.textBaseline, ink, font);
}

/** 글자가 차지하는 폭(advance). measureText는 글자 모양의 경계만 재서 끝의 띄어쓰기를 빼므로 쓰지 않는다 */
function advance(font: SkFont, text: string): number {
  return font.getGlyphWidths(font.getGlyphIDs(text)).reduce((sum, w) => sum + w, 0);
}

function drawCaption(canvas: SkCanvas, box: Rect, caption: FrameCaption): void {
  const place = captionPlacement(box, caption.detail !== null);
  const font = (fontSize: number, fontWeight: (typeof FRAME_WEIGHT)[keyof typeof FRAME_WEIGHT]) => matchFont({ fontFamily: FRAME_FONT_FAMILY, fontSize, fontWeight });
  const ink = Skia.Paint();
  ink.setColor(Skia.Color(FRAME_INK));
  const lead = font(place.titleSize, FRAME_WEIGHT.lead);
  const strong = font(place.titleSize, FRAME_WEIGHT.strong);
  const leadWidth = advance(lead, caption.lead);
  const strongWidth = caption.strong ? advance(strong, caption.strong) : 0;
  let x = box.x + (box.width - leadWidth - strongWidth) / 2;
  canvas.drawText(caption.lead, x, place.titleBaseline, ink, lead);
  x += leadWidth;
  if (caption.strong) canvas.drawText(caption.strong, x, place.titleBaseline, ink, strong);
  if (caption.detail) {
    const detail = font(place.detailSize, FRAME_WEIGHT.detail);
    const muted = Skia.Paint();
    muted.setColor(Skia.Color(FRAME_INK_MUTED));
    canvas.drawText(caption.detail, box.x + (box.width - advance(detail, caption.detail)) / 2, place.detailBaseline, muted, detail);
  }
}

/** 사진의 프레임 배치와 글자. 카메라 프레임이 아니면 caption, 정보 띠가 아니면 stripText는 null */
export function framePlan(settings: EditSettings, photo: { camera: Parameters<typeof frameCaption>[0]; exifDate: string | null }, size: { width: number; height: number }) {
  const layout = frameLayout(settings.frame, size, settings.wideOffset);
  return { layout, caption: layout.caption ? frameCaption(photo.camera, photo.exifDate) : null, stripText: layout.band ? stripCaption(photo.camera, photo.exifDate) : null };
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

/**
 * 흐린 사진(toy-macro-lens-wide). share는 사진 긴 변 대비 흐림 시그마(도메인 blurShare)이고 0이면 만들지 않는다.
 * 미리보기 크기(긴 변 1600 이하)로 줄여서 흐리게 한다. 흐린 그림에는 고해상도 정보가 없어 저장에도 이 크기를 쓴다.
 */
export function makeBlurred(image: SkImage, share: number): SkImage | null {
  if (!(share > 0)) return null;
  const size = previewSize({ width: image.width(), height: image.height() });
  const surface = Skia.Surface.MakeOffscreen(size.width, size.height) ?? Skia.Surface.Make(size.width, size.height);
  if (!surface) return null;
  const sigma = share * Math.max(size.width, size.height);
  const soft = Skia.Paint();
  soft.setImageFilter(Skia.ImageFilter.MakeBlur(sigma, sigma, TileMode.Clamp, null));
  const canvas = surface.getCanvas();
  canvas.saveLayer(soft);
  canvas.drawImageRect(image, Skia.XYWHRect(0, 0, image.width(), image.height()), Skia.XYWHRect(0, 0, size.width, size.height), Skia.Paint());
  canvas.restore();
  surface.flush();
  return surface.makeImageSnapshot().makeNonTextureImage();
}

export class SkiaPhotoRenderer implements PhotoRenderer {
  async render(request: RenderRequest): Promise<{ uri: string }> {
    // request.size는 사진 부분 크기다. 프레임이 있으면 결과는 그보다 크다(edit-info-frames REQ-006)
    const { layout, caption, stripText } = framePlan(request.settings, request.photo, request.size);
    const { width, height } = layout.size;
    const image = await loadImage(request.photo.uri);
    const surface = Skia.Surface.MakeOffscreen(width, height) ?? Skia.Surface.Make(width, height);
    if (!surface) throw new Error(`surface ${width}x${height} failed`);
    drawFramed(surface.getCanvas(), {
      image,
      settings: request.settings,
      grainSeed: request.grainSeed,
      stamp: request.stamp,
      blurred: makeBlurred(image, blurShare(request.settings)),
      layout,
      origin: { x: 0, y: 0 },
      caption,
      stripText,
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
