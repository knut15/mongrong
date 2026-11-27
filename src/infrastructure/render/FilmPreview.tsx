import { Canvas, Picture, Skia, TileMode, createPicture, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';

import type { Photo } from '../../application';
import { blurShare, fitFrame, frameCaption, grainSeed, stripCaption, type EditSettings } from '../../domain';
import { latestCache } from './latest-cache';
import { drawFilm, drawFilmSplit, drawFramed, loadPreviewImage, makeBlurred } from './skia-renderer';
import type { Rect } from './uniforms';

// 편집 화면 미리보기. 저장과 같은 drawFilm으로 그린다. 사진은 영역 안에 비율을 지켜 맞춘다(contain).

export type FilmPreviewProps = {
  photo: Photo;
  settings: EditSettings;
  /** 날짜 각인 문자열. 끄면 null */
  stamp: string | null;
  accessibilityLabel?: string;
  /** 'cover'는 프리셋 썸네일처럼 영역을 꽉 채운다 */
  fit?: 'contain' | 'cover';
  /** 좌우 원본 비교 위치(미리보기 폭 기준 0..1). 없으면 비교하지 않는다(compare-gauge REQ-001) */
  split?: number | null;
  /** 사진을 읽거나 필터를 그리지 못했을 때(REQ-009, 리뷰 R-2) */
  onError?: (error: unknown) => void;
  /** 흐림 반경(pt). 편집 내역 페이지 배경(edit-info-frames REQ-002) */
  blur?: number;
  /** 와이드 위치를 끄는 동안의 안내선 색(toy-macro-lens-wide REQ-001). 없으면 그리지 않는다 */
  cropGuide?: string | null;
};

// 미리보기 1개와 썸네일 16개가 줄인 이미지 하나를 나눠 쓴다
const images = latestCache(loadPreviewImage);
/** 불러온 이미지와 그 이미지의 사진. 다른 사진을 고르면 새 이미지가 올 때까지 이전 사진을 그 사진의 정보(프레임 글자)와 함께 그린다 */
type Loaded = { image: SkImage; photo: Photo };
function useImage(photo: Photo, onError: ((error: unknown) => void) | undefined): Loaded | null {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useEffect(() => {
    let live = true;
    images.get(photo.uri).then(
      (image) => live && setLoaded({ image, photo }),
      (error: unknown) => live && onError?.(error),
    );
    return () => {
      live = false;
    };
  }, [photo, onError]);
  return loaded;
}

function fitRect(image: SkImage, box: { width: number; height: number }, fit: 'contain' | 'cover'): Rect {
  const scale = (fit === 'contain' ? Math.min : Math.max)(box.width / image.width(), box.height / image.height());
  const width = image.width() * scale;
  const height = image.height() * scale;
  return { x: (box.width - width) / 2, y: (box.height - height) / 2, width, height };
}

/** 프레임까지 포함한 결과를 상자 안에 맞춘 배치(contain). 사진 부분 크기를 정한 뒤 그 크기로 다시 배치한다 */
function fittedFrame(settings: EditSettings, photo: Photo, image: SkImage, box: { width: number; height: number }) {
  const { layout, origin } = fitFrame(settings.frame, { width: image.width(), height: image.height() }, box, settings.wideOffset);
  return { layout, origin, caption: layout.caption ? frameCaption(photo.camera, photo.exifDate) : null, stripText: layout.band ? stripCaption(photo.camera, photo.exifDate) : null };
}

// 흐린 이미지는 사진마다 최근 두 가지 세기만 둔다(토이 필름 썸네일의 고정 값과 접사의 지금 단계)
const blurredCache = new WeakMap<SkImage, { share: number; image: SkImage | null }[]>();
function blurredOf(image: SkImage, share: number): SkImage | null {
  if (!(share > 0)) return null;
  const list = blurredCache.get(image) ?? [];
  const hit = list.find((e) => e.share === share);
  if (hit) return hit.image;
  const made = makeBlurred(image, share);
  blurredCache.set(image, [{ share, image: made }, ...list].slice(0, 2));
  return made;
}

export function FilmPreview({ photo, settings, stamp, accessibilityLabel, fit = 'contain', split = null, onError, blur = 0, cropGuide = null }: FilmPreviewProps) {
  const loaded = useImage(photo, onError);
  const [box, setBox] = useState({ width: 0, height: 0 });
  // 그레인 무늬도 그리는 이미지의 사진 기준(저장 결과와 같게)
  const shownId = loaded?.photo.id ?? photo.id;
  const seed = useMemo(() => grainSeed(shownId), [shownId]);
  const drawn = useMemo(() => {
    if (!loaded || !box.width || !box.height) return { picture: null, error: null };
    // 프레임 글자는 그리는 이미지의 사진 정보로 쓴다(새 사진을 불러오는 동안 글자만 먼저 바뀌지 않게)
    const { image, photo: shown } = loaded;
    try {
      const picture = createPicture((canvas) => {
        if (blur > 0) {
          const soft = Skia.Paint();
          soft.setImageFilter(Skia.ImageFilter.MakeBlur(blur, blur, TileMode.Clamp, null));
          canvas.saveLayer(soft);
        }
        // 프레임은 큰 미리보기(contain)에만 그린다. 썸네일(cover)과 원본 비교는 사진만(edit-info-frames 비범위)
        const blurred = blurredOf(image, blurShare(settings));
        if (split == null && fit === 'contain') drawFramed(canvas, { image, blurred, settings, grainSeed: seed, stamp, cropGuide, ...fittedFrame(settings, shown, image, box) });
        else {
          const drawing = { image, blurred, settings, grainSeed: seed, stamp, rect: fitRect(image, box, fit) };
          if (split == null) drawFilm(canvas, drawing);
          else drawFilmSplit(canvas, drawing, split, box);
        }
        if (blur > 0) canvas.restore();
      }, box);
      return { picture, error: null };
    } catch (error) {
      return { picture: null, error };
    }
  }, [loaded, box, settings, seed, stamp, fit, split, blur, cropGuide]);
  useEffect(() => {
    if (drawn.error) onError?.(drawn.error);
  }, [drawn.error, onError]);
  const picture = drawn.picture;
  const onLayout = (e: LayoutChangeEvent) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height });
  return (
    <View style={{ flex: 1 }} onLayout={onLayout} role="img" accessibilityLabel={accessibilityLabel}>
      {picture ? (
        <Canvas style={{ flex: 1 }}>
          <Picture picture={picture} />
        </Canvas>
      ) : null}
    </View>
  );
}
