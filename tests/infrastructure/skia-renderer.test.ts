// SkiaPhotoRenderer가 결과 파일을 다 쓴 뒤에만 주소를 돌려주는지(리뷰 R-1, REQ-007·REQ-008).
// Skia·파일 시스템은 네이티브 모듈이라 흉내 낸다. 셰이더 픽셀은 film-shader.test.ts가 실제 Skia로 본다.
import { latestCache } from '../../src/infrastructure/render/latest-cache';
import { SkiaPhotoRenderer, drawFilmSplit, drawFramed, loadPreviewImage } from '../../src/infrastructure/render/skia-renderer';
import { DEFAULT_MACRO, DEFAULT_SETTINGS, ORIGINAL_SETTINGS, blurShare, frameLayout, stripPlacement } from '../../src/domain';
import { filmUniforms, flattenUniforms } from '../../src/infrastructure/render/uniforms';

const mockWrites: { uri: string; bytes: Uint8Array; done: boolean }[] = [];
let mockFinishWrite: (() => void) | null = null;
let mockDecodeSize: [number, number] = [30, 20];
const mockScaled: { w: number; h: number; dst: unknown }[] = [];
const mockDisposed: unknown[] = [];
const mockUniforms: number[][] = [];
const mockSurfaces: { w: number; h: number }[] = [];
const mockRects: { x: number; y: number; width: number; height: number; color: unknown }[] = [];
const mockTexts: { text: string; x: number; y: number }[] = [];
const mockChildren: { blurred: boolean; at: [number, number] }[][] = [];
const mockBlurs: number[] = [];
const mockOps: string[] = [];

jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: class {
    uri: string;
    constructor(dir: string, name: string) {
      this.uri = `${dir}/${name}`;
    }
    write(bytes: Uint8Array) {
      const entry = { uri: this.uri, bytes, done: false };
      mockWrites.push(entry);
      return new Promise<void>((resolve) => {
        mockFinishWrite = () => {
          entry.done = true;
          resolve();
        };
      });
    }
  },
}));

jest.mock('@shopify/react-native-skia', () => {
  const makePaint = () => {
    const p: { color: unknown; setShader(): void; setColor(c: unknown): void; setMaskFilter(): void; setImageFilter(): void; setAlphaf(): void; setStyle(): void; setStrokeWidth(): void; copy(): unknown } = {
      color: null,
      setImageFilter() {},
      setAlphaf() {},
      setStyle() {},
      setStrokeWidth() {},
      setShader() {},
      setColor(c: unknown) {
        p.color = c;
      },
      setMaskFilter() {},
      copy() {
        return makePaint();
      },
    };
    return p;
  };
  return {
    BlurStyle: { Normal: 0 },
    ClipOp: { Intersect: 1 },
    FilterMode: { Linear: 1 },
    ImageFormat: { JPEG: 3 },
    MipmapMode: { None: 0 },
    PaintStyle: { Stroke: 1 },
    TileMode: { Clamp: 0 },
    // 글자 하나 폭 = 크기의 절반. 실제 Skia처럼 measureText는 끝의 띄어쓰기를 빼고 잰다
    matchFont: ({ fontSize }: { fontSize: number }) => ({
      measureText: (t: string) => ({ width: t.trimEnd().length * fontSize * 0.5 }),
      getGlyphIDs: (t: string) => Array.from(t, () => 1),
      getGlyphWidths: (ids: number[]) => ids.map(() => fontSize * 0.5),
    }),
    Skia: {
      Data: { fromURI: async (uri: string) => ({ uri }) },
      Image: {
        MakeImageFromEncoded: () => {
          const [width, height] = mockDecodeSize;
          const image = { width: () => width, height: () => height, makeShaderOptions: (...a: unknown[]) => ({ blurred: false, at: (a[4] as { at: [number, number] }).at }), dispose: () => mockDisposed.push(image) };
          return image;
        },
      },
      RuntimeEffect: { Make: () => ({ makeShaderWithChildren: (u: number[], children: { blurred: boolean; at: [number, number] }[]) => (mockUniforms.push(u), mockChildren.push(children), {}) }) },
      ImageFilter: { MakeBlur: (sigma: number) => (mockBlurs.push(sigma), {}) },
      Surface: {
        MakeOffscreen: (w: number, h: number) => (mockSurfaces.push({ w, h }), {
          getCanvas: () => ({
            drawRect: (r: { x: number; y: number; width: number; height: number }, p: { color: unknown }) => mockRects.push({ ...r, color: p.color }),
            drawText: (text: string, x: number, y: number) => mockTexts.push({ text, x, y }),
            drawImageRect: (_i: unknown, _s: unknown, dst: unknown) => mockScaled.push({ w, h, dst }),
            saveLayer: () => mockOps.push('saveLayer'),
            restore: () => mockOps.push('restore'),
          }),
          flush() {},
          makeImageSnapshot: () => ({
            encodeToBytes: () => new Uint8Array([0xff, 0xd8, 0xff]),
            makeNonTextureImage: () => ({ width: () => w, height: () => h, small: true, makeShaderOptions: (...a: unknown[]) => ({ blurred: true, at: (a[4] as { at: [number, number] }).at }) }),
          }),
        }),
      },
      Matrix: () => {
        const m = { at: [0, 0] as [number, number], translate(x: number, y: number) { m.at = [x, y]; }, scale() {} };
        return m;
      },
      Shader: { MakeLinearGradient: () => ({}) },
      Paint: () => makePaint(),
      XYWHRect: (x: number, y: number, width: number, height: number) => ({ x, y, width, height }),
      Color: (c: string) => c,
      MaskFilter: { MakeBlur: () => ({}) },
    },
  };
});

const photo = { id: 'asset/1', uri: 'file:///picked/a.jpg', size: { width: 30, height: 20 }, exifDate: null, location: null, camera: null };

test('파일 쓰기가 끝나기 전에는 결과를 돌려주지 않는다', async () => {
  const pending = new SkiaPhotoRenderer().render({ photo, settings: DEFAULT_SETTINGS, size: { width: 30, height: 20 }, stamp: null, grainSeed: 0.5 });
  let resolved = false;
  pending.then(() => (resolved = true));
  for (let i = 0; i < 5 && !mockFinishWrite; i++) await Promise.resolve();
  expect(mockWrites).toHaveLength(1);
  await Promise.resolve();
  expect(resolved).toBe(false);
  mockFinishWrite!();
  const out = await pending;
  expect(out.uri).toBe(mockWrites[0].uri);
  expect(mockWrites[0].done).toBe(true);
  expect(out.uri).toMatch(/^file:\/\/\/cache\/mongrong-asset1-/);
  expect(out.uri).not.toContain('picked');
});

describe('미리보기 이미지 캐시(리뷰 R-3)', () => {
  test('같은 사진은 한 번만 읽고, 다른 사진을 고르면 이전 사진을 놓는다', async () => {
    const load = jest.fn(async (uri: string) => `image:${uri}`);
    const cache = latestCache(load);
    await cache.get('a');
    await cache.get('a');
    expect(load).toHaveBeenCalledTimes(1);
    await cache.get('b');
    await cache.get('a');
    expect(load.mock.calls.map((c) => c[0])).toEqual(['a', 'b', 'a']);
  });
  test('읽기에 실패하면 다음에 다시 읽는다', async () => {
    const load = jest.fn().mockRejectedValueOnce(new Error('decode')).mockResolvedValue('ok');
    const cache = latestCache(load);
    await expect(cache.get('a')).rejects.toThrow('decode');
    await expect(cache.get('a')).resolves.toBe('ok');
  });
});

describe('미리보기 축소(more-presets AC-005)', () => {
  beforeEach(() => {
    mockScaled.length = 0;
    mockDisposed.length = 0;
  });
  test('6000x4000 사진은 1600x1067로 줄인 일반 이미지를 돌려주고 원본 디코드를 놓는다', async () => {
    mockDecodeSize = [6000, 4000];
    const img = (await loadPreviewImage('file:///p.jpg')) as unknown as { width(): number; height(): number; small?: boolean };
    expect([img.width(), img.height(), img.small]).toEqual([1600, 1067, true]);
    expect(mockScaled).toEqual([{ w: 1600, h: 1067, dst: { x: 0, y: 0, width: 1600, height: 1067 } }]);
    expect(mockDisposed).toHaveLength(1);
  });
  test('1600 이하 사진은 줄이지 않고 그대로 쓴다', async () => {
    mockDecodeSize = [1200, 900];
    const img = (await loadPreviewImage('file:///p.jpg')) as unknown as { width(): number };
    expect(img.width()).toBe(1200);
    expect(mockScaled).toHaveLength(0);
    expect(mockDisposed).toHaveLength(0);
  });
  test('저장 렌더는 줄이지 않은 원본에서 그린다', async () => {
    mockDecodeSize = [6000, 4000];
    const pending = new SkiaPhotoRenderer().render({ photo, settings: DEFAULT_SETTINGS, size: { width: 4096, height: 2731 }, stamp: null, grainSeed: 0.5 });
    for (let i = 0; i < 5 && mockWrites.length < 2; i++) await Promise.resolve();
    mockFinishWrite!();
    await pending;
    expect(mockScaled).toHaveLength(0);
  });
});

describe('좌우 원본 비교 그리기(compare-gauge AC-004)', () => {
  test('지금 설정으로 전체를 그린 뒤 왼쪽 split만 잘라 원본 설정으로 덧그린다', () => {
    mockUniforms.length = 0;
    const calls: string[] = [];
    const canvas = {
      drawRect: () => calls.push('draw'),
      save: () => calls.push('save'),
      clipRect: (r: { x: number; y: number; width: number; height: number }) => calls.push(`clip ${r.x},${r.y},${r.width},${r.height}`),
      restore: () => calls.push('restore'),
    };
    const image = { width: () => 300, height: () => 200, makeShaderOptions: () => ({}) };
    const rect = { x: 0, y: 10, width: 300, height: 200 };
    const settings = { ...DEFAULT_SETTINGS, presetId: 'mono' as const };
    drawFilmSplit(canvas as never, { image: image as never, settings, grainSeed: 0.5, stamp: null, rect }, 0.4, { width: 300, height: 220 });
    expect(calls).toEqual(['draw', 'save', 'clip 0,0,120,220', 'draw', 'restore']);
    expect(mockUniforms[0]).toEqual(flattenUniforms(filmUniforms(settings, 0.5, rect)));
    expect(mockUniforms[1]).toEqual(flattenUniforms(filmUniforms(ORIGINAL_SETTINGS, 0.5, rect)));
  });
  test('날짜 각인은 보정 쪽에만 그리고 원본 쪽 덧그리기에는 넣지 않는다', () => {
    const calls: string[] = [];
    const canvas = { drawRect: () => calls.push('draw'), save: () => calls.push('save'), clipRect: () => calls.push('clip'), restore: () => calls.push('restore') };
    const image = { width: () => 300, height: () => 200, makeShaderOptions: () => ({}) };
    drawFilmSplit(canvas as never, { image: image as never, settings: DEFAULT_SETTINGS, grainSeed: 0, stamp: "'24 03 05", rect: { x: 0, y: 0, width: 300, height: 200 } }, 0.4, { width: 300, height: 200 });
    const afterClip = calls.slice(calls.indexOf('clip') + 1);
    expect(calls.indexOf('save')).toBeGreaterThan(2); // 사진 1번 + 각인 사각형들
    expect(afterClip).toEqual(['draw', 'restore']); // 원본 쪽은 사진 1번만
  });
  test('split 0이면 덧그리지 않는다', () => {
    const calls: string[] = [];
    const canvas = { drawRect: () => calls.push('draw'), save: () => calls.push('save'), clipRect: () => calls.push('clip'), restore: () => calls.push('restore') };
    const image = { width: () => 10, height: () => 10, makeShaderOptions: () => ({}) };
    drawFilmSplit(canvas as never, { image: image as never, settings: DEFAULT_SETTINGS, grainSeed: 0, stamp: null, rect: { x: 0, y: 0, width: 10, height: 10 } }, 0, { width: 10, height: 10 });
    expect(calls).toEqual(['draw']);
  });
});

describe('프레임 저장(edit-info-frames AC-008)', () => {
  const finish = async (pending: Promise<unknown>) => {
    for (let i = 0; i < 10 && !mockFinishWrite; i++) await Promise.resolve();
    mockFinishWrite!();
    await pending;
  };
  beforeEach(() => {
    mockSurfaces.length = 0;
    mockRects.length = 0;
    mockTexts.length = 0;
    mockFinishWrite = null;
    mockDecodeSize = [4000, 3000];
  });
  const camera = { make: 'Apple', model: 'iPhone 18 Pro', lens: null, focalLength: null, focalLength35: 24, fNumber: 1.8, exposureTime: 1 / 120, iso: 64 };

  test('카메라 프레임: 결과는 배치 계산의 크기, 흰 바탕 위 사진 자리에 그리고 아래에 글자 두 줄', async () => {
    const size = { width: 4000, height: 3000 };
    const settings = { ...DEFAULT_SETTINGS, frame: 'camera' as const };
    await finish(new SkiaPhotoRenderer().render({ photo: { ...photo, camera }, settings, size, stamp: null, grainSeed: 0.5 }));
    const layout = frameLayout('camera', size);
    expect(mockSurfaces).toEqual([{ w: layout.size.width, h: layout.size.height }]);
    expect(mockRects[0]).toEqual({ x: 0, y: 0, width: layout.size.width, height: layout.size.height, color: '#FFFFFF' });
    expect(mockRects[1]).toMatchObject(layout.photo);
    expect(mockTexts.map((t) => t.text)).toEqual(['Shot on ', 'iPhone 18 Pro', '24mm  f/1.8  1/120s  ISO 64']);
    for (const t of mockTexts) expect(t.y).toBeGreaterThan(layout.photo.y + layout.photo.height);
    // 모델 이름은 "Shot on "의 띄어쓰기 폭까지 지나서 시작한다(붙어 나오던 결함의 회귀)
    const [lead, strong] = mockTexts;
    expect(strong.x - lead.x).toBeCloseTo('Shot on '.length * ((layout.caption!.height * 0.2) / 2));
  });

  test('와이드 배경색: 와이드+검은색이면 바탕이 검정, 기본은 흰색, 카메라 프레임은 검은색을 골라도 흰색(AC-006)', async () => {
    const size = { width: 3000, height: 4000 };
    const cases = [['wide', 'black', '#000000'], ['wide', 'white', '#FFFFFF'], ['camera', 'black', '#FFFFFF']] as const;
    for (const [frame, wideBackground, color] of cases) {
      mockRects.length = 0;
      mockFinishWrite = null;
      await finish(new SkiaPhotoRenderer().render({ photo: { ...photo, camera }, settings: { ...DEFAULT_SETTINGS, frame, wideBackground }, size, stamp: null, grainSeed: 0.5 }));
      expect(mockRects[0].color).toBe(color);
    }
  });

  test('와이드 프레임: 16:9 사진 자리와 위아래 흰 여백, 글자 없음', async () => {
    const size = { width: 3000, height: 4000 };
    await finish(new SkiaPhotoRenderer().render({ photo: { ...photo, camera }, settings: { ...DEFAULT_SETTINGS, frame: 'wide' }, size, stamp: null, grainSeed: 0.5 }));
    const layout = frameLayout('wide', size);
    expect(mockSurfaces).toEqual([{ w: layout.size.width, h: layout.size.height }]);
    expect(mockRects[0].color).toBe('#FFFFFF');
    expect(mockRects[1]).toMatchObject(layout.photo);
    expect(mockTexts).toEqual([]);
  });

  test('프레임 없음: 지금처럼 사진 크기 그대로, 흰 바탕 없음', async () => {
    const size = { width: 4000, height: 3000 };
    await finish(new SkiaPhotoRenderer().render({ photo, settings: DEFAULT_SETTINGS, size, stamp: null, grainSeed: 0.5 }));
    expect(mockSurfaces).toEqual([{ w: 4000, h: 3000 }]);
    expect(mockRects).toHaveLength(1);
    expect(mockRects[0]).toMatchObject({ x: 0, y: 0, width: 4000, height: 3000 });
  });
});

describe('와이드 위치·흐림·안내선(toy-macro-lens-wide AC-003, AC-008)', () => {
  const finish = async (pending: Promise<unknown>) => {
    for (let i = 0; i < 10 && !mockFinishWrite; i++) await Promise.resolve();
    mockFinishWrite!();
    await pending;
  };
  beforeEach(() => {
    mockSurfaces.length = 0;
    mockRects.length = 0;
    mockChildren.length = 0;
    mockBlurs.length = 0;
    mockScaled.length = 0;
    mockOps.length = 0;
    mockFinishWrite = null;
    mockDecodeSize = [3000, 4000];
  });
  const size = { width: 3000, height: 4000 };

  test('저장은 고른 와이드 위치대로 원본을 놓는다', async () => {
    for (const wideOffset of [-100, 0, 100]) {
      mockChildren.length = 0;
      mockFinishWrite = null;
      await finish(new SkiaPhotoRenderer().render({ photo, settings: { ...DEFAULT_SETTINGS, frame: 'wide', wideOffset }, size, stamp: null, grainSeed: 0.5 }));
      const layout = frameLayout('wide', size, wideOffset);
      expect(mockChildren[0][0].at).toEqual([layout.image.x, layout.image.y]);
    }
    expect(frameLayout('wide', size, -100).image.y).not.toBe(frameLayout('wide', size, 100).image.y);
  });

  test('흐림이 없으면 흐린 이미지를 만들지 않고 원본을 둘째 자식으로 넘긴다', async () => {
    await finish(new SkiaPhotoRenderer().render({ photo, settings: DEFAULT_SETTINGS, size, stamp: null, grainSeed: 0.5 }));
    expect(mockSurfaces).toHaveLength(1);
    expect(mockBlurs).toEqual([]);
    expect(mockChildren[0].map((c) => c.blurred)).toEqual([false, false]);
  });

  test.each([
    ['접사', { ...DEFAULT_SETTINGS, macro: { ...DEFAULT_MACRO, on: true, level: 8 } }],
    ['토이 필름', { ...DEFAULT_SETTINGS, presetId: 'toyMono' as const }],
  ])('%s: 긴 변 1600으로 줄여 흐리게 만든 이미지를 둘째 자식으로 넘긴다', async (_, settings) => {
    await finish(new SkiaPhotoRenderer().render({ photo, settings, size, stamp: null, grainSeed: 0.5 }));
    // 결과 표면과 흐린 이미지 표면
    expect(mockSurfaces).toEqual(expect.arrayContaining([{ w: 3000, h: 4000 }, { w: 1200, h: 1600 }]));
    expect(mockBlurs).toEqual([blurShare(settings) * 1600]);
    expect(mockScaled).toEqual([{ w: 1200, h: 1600, dst: { x: 0, y: 0, width: 1200, height: 1600 } }]);
    expect(mockChildren[0].map((c) => c.blurred)).toEqual([false, true]);
    // 두 자식은 같은 자리에 놓인다
    expect(mockChildren[0][1].at).toEqual(mockChildren[0][0].at);
  });

  test('안내선: 잘려 나갈 부분을 옅은 레이어로 먼저 그리고, 사진 자리에 테두리를 그린다. 색이 없으면 그리지 않는다', () => {
    const draw = (cropGuide: string | null) => {
      const calls: string[] = [];
      const canvas = {
        drawRect: (r: { x: number; y: number; width: number; height: number }, p: { color: unknown }) => calls.push(`rect ${Math.round(r.y)},${Math.round(r.height)} ${p.color ?? ''}`.trim()),
        saveLayer: () => calls.push('saveLayer'),
        restore: () => calls.push('restore'),
      };
      const image = { width: () => 300, height: () => 400, makeShaderOptions: () => ({}) };
      const layout = frameLayout('wide', { width: 300, height: 400 }, 0);
      drawFramed(canvas as never, { image: image as never, settings: { ...DEFAULT_SETTINGS, frame: 'wide' }, grainSeed: 0, stamp: null, layout, origin: { x: 0, y: 0 }, caption: null, cropGuide });
      return { calls, layout };
    };
    const { calls, layout } = draw('#F08A24');
    const photo = `rect ${layout.photo.y},${layout.photo.height}`;
    expect(calls).toEqual([
      `rect 0,${layout.size.height} #FFFFFF`,
      'saveLayer',
      `rect ${Math.round(layout.image.y)},${Math.round(layout.image.height)}`,
      'restore',
      photo,
      `${photo} #F08A24`,
    ]);
    expect(draw(null).calls).toEqual([`rect 0,${layout.size.height} #FFFFFF`, photo]);
  });
});

describe('정보 띠 저장(frame-strip AC-004)', () => {
  const finish = async (pending: Promise<unknown>) => {
    for (let i = 0; i < 10 && !mockFinishWrite; i++) await Promise.resolve();
    mockFinishWrite!();
    await pending;
  };
  beforeEach(() => {
    mockSurfaces.length = 0;
    mockRects.length = 0;
    mockTexts.length = 0;
    mockFinishWrite = null;
    mockDecodeSize = [4000, 3000];
  });
  const camera = { make: 'Apple', model: 'iPhone 15 Pro', lens: null, focalLength: null, focalLength35: 24, fNumber: 1.8, exposureTime: 1 / 120, iso: 64 };
  const size = { width: 4000, height: 3000 };
  const settings = { ...DEFAULT_SETTINGS, frame: 'strip' as const };

  test('사진 크기 그대로, 띠 위에 선과 오른쪽 아래 글자 한 줄', async () => {
    await finish(new SkiaPhotoRenderer().render({ photo: { ...photo, camera, exifDate: '2026:10:03 15:20:00' }, settings, size, stamp: null, grainSeed: 0.5 }));
    const { band } = frameLayout('strip', size);
    expect(mockSurfaces).toEqual([{ w: 4000, h: 3000 }]);
    expect(mockTexts.map((t) => t.text)).toEqual(['iPhone 15 Pro · 24 mm  /  2026.10.03']);
    const [text] = mockTexts;
    expect(text.y).toBeGreaterThan(band!.y);
    expect(text.y).toBeLessThanOrEqual(band!.y + band!.height);
    // 오른쪽 정렬: 글자 끝이 오른쪽 여백에 닿는다(목 글꼴은 글자당 크기의 절반). 선은 띠 안의 가는 사각형
    const place = stripPlacement(band!);
    expect(text.x + text.text.length * place.textSize * 0.5).toBeCloseTo(place.right);
    expect(mockRects.some((r) => r.y > band!.y && r.height < 10 && r.width < size.width)).toBe(true);
  });

  test('날짜 각인은 띠 위로 올라가 선·글자와 겹치지 않는다', async () => {
    await finish(new SkiaPhotoRenderer().render({ photo: { ...photo, camera, exifDate: '2026:10:03 15:20:00' }, settings, size, stamp: "'26 10 03", grainSeed: 0.5 }));
    const { band } = frameLayout('strip', size);
    const stampRects = mockRects.filter((r) => r.height > 10 && r.height < band!.height && r.width < size.width);
    expect(stampRects.length).toBeGreaterThan(0);
    for (const r of stampRects) expect(r.y + r.height).toBeLessThanOrEqual(band!.y);
  });

  test('글자가 없으면 띠도 없다', async () => {
    await finish(new SkiaPhotoRenderer().render({ photo, settings, size, stamp: null, grainSeed: 0.5 }));
    expect(mockTexts).toEqual([]);
    expect(mockRects).toHaveLength(1);
  });
});
