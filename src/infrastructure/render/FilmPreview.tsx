import { Canvas, Picture, createPicture, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';

import type { Photo } from '../../application';
import { grainSeed, type EditSettings } from '../../domain';
import { latestCache } from './latest-cache';
import { drawFilm, drawFilmSplit, loadPreviewImage } from './skia-renderer';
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
};

// 미리보기 1개와 썸네일 16개가 줄인 이미지 하나를 나눠 쓴다
const images = latestCache(loadPreviewImage);
function useImage(uri: string, onError: ((error: unknown) => void) | undefined): SkImage | null {
  const [image, setImage] = useState<SkImage | null>(null);
  useEffect(() => {
    let live = true;
    images.get(uri).then(
      (i) => live && setImage(i),
      (error: unknown) => live && onError?.(error),
    );
    return () => {
      live = false;
    };
  }, [uri, onError]);
  return image;
}

function fitRect(image: SkImage, box: { width: number; height: number }, fit: 'contain' | 'cover'): Rect {
  const scale = (fit === 'contain' ? Math.min : Math.max)(box.width / image.width(), box.height / image.height());
  const width = image.width() * scale;
  const height = image.height() * scale;
  return { x: (box.width - width) / 2, y: (box.height - height) / 2, width, height };
}

export function FilmPreview({ photo, settings, stamp, accessibilityLabel, fit = 'contain', split = null, onError }: FilmPreviewProps) {
  const image = useImage(photo.uri, onError);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const seed = useMemo(() => grainSeed(photo.id), [photo.id]);
  const drawn = useMemo(() => {
    if (!image || !box.width || !box.height) return { picture: null, error: null };
    try {
      const drawing = { image, settings, grainSeed: seed, stamp, rect: fitRect(image, box, fit) };
      const picture = createPicture((canvas) => (split == null ? drawFilm(canvas, drawing) : drawFilmSplit(canvas, drawing, split, box)), box);
      return { picture, error: null };
    } catch (error) {
      return { picture: null, error };
    }
  }, [image, box, settings, seed, stamp, fit, split]);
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
