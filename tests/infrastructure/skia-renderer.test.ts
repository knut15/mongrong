// SkiaPhotoRenderer가 결과 파일을 다 쓴 뒤에만 주소를 돌려주는지(리뷰 R-1, REQ-007·REQ-008).
// Skia·파일 시스템은 네이티브 모듈이라 흉내 낸다. 셰이더 픽셀은 film-shader.test.ts가 실제 Skia로 본다.
import { latestCache } from '../../src/infrastructure/render/latest-cache';
import { SkiaPhotoRenderer, drawFilmSplit, loadPreviewImage } from '../../src/infrastructure/render/skia-renderer';
import { DEFAULT_SETTINGS, ORIGINAL_SETTINGS, frameLayout } from '../../src/domain';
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
    const p: { color: unknown; setShader(): void; setColor(c: unknown): void; setMaskFilter(): void; copy(): unknown } = {
      color: null,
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
          const image = { width: () => width, height: () => height, makeShaderOptions: () => ({}), dispose: () => mockDisposed.push(image) };
          return image;
        },
      },
      RuntimeEffect: { Make: () => ({ makeShaderWithChildren: (u: number[]) => (mockUniforms.push(u), {}) }) },
      Surface: {
        MakeOffscreen: (w: number, h: number) => (mockSurfaces.push({ w, h }), {
          getCanvas: () => ({
            drawRect: (r: { x: number; y: number; width: number; height: number }, p: { color: unknown }) => mockRects.push({ ...r, color: p.color }),
            drawText: (text: string, x: number, y: number) => mockTexts.push({ text, x, y }),
            drawImageRect: (_i: unknown, _s: unknown, dst: unknown) => mockScaled.push({ w, h, dst }),
          }),
          flush() {},
          makeImageSnapshot: () => ({
            encodeToBytes: () => new Uint8Array([0xff, 0xd8, 0xff]),
            makeNonTextureImage: () => ({ width: () => w, height: () => h, small: true }),
          }),
        }),
      },
      Matrix: () => ({ translate() {}, scale() {} }),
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
