// 와이드 위치·토이 필름·접사·렌즈 필터의 설정과 계산(toy-macro-lens-wide AC-001·AC-004, REQ-003~005)
import {
  DEFAULT_LENS,
  DEFAULT_MACRO,
  DEFAULT_SETTINGS,
  EDGE_BLUR_SHARE,
  FILM_PRESETS,
  IDENTITY_PARAMS,
  NEW_PRESETS,
  ORIGINAL_SETTINGS,
  RECIPES,
  applyRecipe,
  blurShare,
  clampMacro,
  clampWideOffset,
  cplAmount,
  effectiveParams,
  findPreset,
  fitFrame,
  frameLayout,
  matchesRecipe,
  wideSlack,
} from '../../src/domain';

const portrait = { width: 3000, height: 4000 };
const landscape = { width: 4000, height: 3000 };
const panorama = { width: 4000, height: 1500 };

describe('와이드 위치(AC-001)', () => {
  test.each([
    ['세로', portrait, 'vertical'],
    ['가로 4:3', landscape, 'vertical'],
    ['16:9보다 넓은', panorama, 'horizontal'],
  ] as const)('%s 사진은 잘리는 방향으로만 움직이고 16:9 자리를 항상 덮는다', (_, size, axis) => {
    const at = (offset: number) => frameLayout('wide', size, offset);
    const [first, mid, last] = [at(-100), at(0), at(100)];
    for (const l of [first, mid, last]) {
      expect(l.photo).toEqual(mid.photo);
      expect(l.image.x).toBeLessThanOrEqual(l.photo.x + 1e-6);
      expect(l.image.y).toBeLessThanOrEqual(l.photo.y + 1e-6);
      expect(l.image.x + l.image.width).toBeGreaterThanOrEqual(l.photo.x + l.photo.width - 1e-6);
      expect(l.image.y + l.image.height).toBeGreaterThanOrEqual(l.photo.y + l.photo.height - 1e-6);
    }
    if (axis === 'vertical') {
      // −100은 원본의 위 끝, 100은 아래 끝이 보인다
      expect(first.image.y).toBeCloseTo(first.photo.y);
      expect(last.image.y + last.image.height).toBeCloseTo(last.photo.y + last.photo.height);
      expect(first.image.x).toBeCloseTo(last.image.x);
    } else {
      expect(first.image.x).toBeCloseTo(first.photo.x);
      expect(last.image.x + last.image.width).toBeCloseTo(last.photo.x + last.photo.width);
      expect(first.image.y).toBeCloseTo(last.image.y);
    }
    expect(wideSlack(size)?.axis).toBe(axis);
    expect(wideSlack(size)!.length).toBeCloseTo(axis === 'vertical' ? mid.image.height - mid.photo.height : mid.image.width - mid.photo.width);
  });

  test('범위 밖 값은 끝으로 자르고, 숫자가 아니면 가운데다', () => {
    expect(frameLayout('wide', portrait, 500)).toEqual(frameLayout('wide', portrait, 100));
    expect(frameLayout('wide', portrait, -500)).toEqual(frameLayout('wide', portrait, -100));
    expect(frameLayout('wide', portrait, NaN)).toEqual(frameLayout('wide', portrait, 0));
    expect([clampWideOffset(140), clampWideOffset(-140), clampWideOffset(12.4), clampWideOffset(NaN)]).toEqual([100, -100, 12, 0]);
  });

  test('이미 16:9인 사진은 옮길 곳이 없다', () => {
    expect(wideSlack({ width: 1600, height: 900 })).toBeNull();
  });

  test('다른 프레임은 위치 값의 영향을 받지 않는다', () => {
    expect(frameLayout('camera', portrait, 80)).toEqual(frameLayout('camera', portrait));
    expect(frameLayout('none', portrait, 80)).toEqual(frameLayout('none', portrait));
  });

  test('fitFrame: 프레임까지 상자 안에 맞추고 가운데에 둔다', () => {
    const box = { width: 300, height: 400 };
    const { layout, origin } = fitFrame('wide', portrait, box, -100);
    expect(layout.size.width).toBeCloseTo(300, 0);
    expect(layout.size.height).toBeLessThanOrEqual(400);
    expect(origin.y).toBeCloseTo((400 - layout.size.height) / 2);
    expect(layout.image.y).toBeCloseTo(layout.photo.y);
    const none = fitFrame('none', portrait, box);
    expect(none.layout.size).toEqual({ width: 300, height: 400 });
  });
});

describe('토이 필름(AC-004, REQ-002)', () => {
  const toys = FILM_PRESETS.slice(-3);
  test('끝 3개가 토이 컬러·흑백·크로스이고 새 필름으로 표시된다', () => {
    expect(toys.map((p) => p.name)).toEqual(['Toy Pop', 'Toy Grey', 'Toy Cross']);
    expect(NEW_PRESETS).toEqual(toys.map((p) => p.id));
  });
  test('세 필름 모두 강한 비네팅과 가장자리 흐림이 있고, 빛샘은 컬러만, 흑백은 채도 −1', () => {
    for (const p of toys) {
      expect(p.params.vignette).toBeGreaterThanOrEqual(0.55);
      expect(p.params.edgeBlur).toBeGreaterThan(0.5);
    }
    expect(toys.map((p) => p.params.leak > 0)).toEqual([true, false, false]);
    expect(findPreset('toyMono').params.saturation).toBe(-1);
    for (const p of FILM_PRESETS.slice(0, -3)) expect([p.params.edgeBlur, p.params.leak]).toEqual([0, 0]);
  });
  test('강도 0이면 가장자리 흐림·빛샘도 0, 50이면 절반', () => {
    const p = findPreset('toyColor').params;
    expect(effectiveParams(p, 0)).toMatchObject({ edgeBlur: IDENTITY_PARAMS.edgeBlur, leak: IDENTITY_PARAMS.leak });
    expect(effectiveParams(p, 50).edgeBlur).toBeCloseTo(p.edgeBlur / 2);
    expect(effectiveParams(p, 50).leak).toBeCloseTo(p.leak / 2);
  });
});

describe('접사·렌즈 필터 설정(REQ-003~005)', () => {
  test('기본과 원본 비교 설정은 와이드 가운데, 접사·렌즈 필터 끔', () => {
    for (const s of [DEFAULT_SETTINGS, ORIGINAL_SETTINGS]) expect(s).toMatchObject({ wideOffset: 0, macro: DEFAULT_MACRO, lens: DEFAULT_LENS });
    expect(DEFAULT_MACRO).toEqual({ on: false, x: 0.5, y: 0.5, level: 6 });
    expect(DEFAULT_LENS).toEqual({ nd: 0, cpl: null, uv: false });
  });
  test('접사 값은 위치 0..1, 단계 1..10으로 자른다', () => {
    expect(clampMacro({ on: true, x: -0.2, y: 1.4, level: 14 })).toEqual({ on: true, x: 0, y: 1, level: 10 });
    expect(clampMacro({ on: true, x: NaN, y: 0.3, level: 0 })).toEqual({ on: true, x: 0.5, y: 0.3, level: 1 });
  });
  test('CPL 세기: 끔·0도는 0, 90도는 1, 범위 밖은 자른다', () => {
    expect([null, 0, 45, 90, 120].map((cpl) => cplAmount({ ...DEFAULT_LENS, cpl }))).toEqual([0, 0, 0.5, 1, 1]);
  });
  test('흐림 세기: 흐림이 없으면 0, 토이 필름은 고정 값, 접사는 단계가 클수록 크다', () => {
    expect(blurShare(DEFAULT_SETTINGS)).toBe(0);
    expect(blurShare({ ...DEFAULT_SETTINGS, presetId: 'toyMono' })).toBe(EDGE_BLUR_SHARE);
    expect(blurShare({ ...DEFAULT_SETTINGS, presetId: 'toyMono', intensity: 0 })).toBe(0);
    const macro = (level: number) => blurShare({ ...DEFAULT_SETTINGS, macro: { ...DEFAULT_MACRO, on: true, level } });
    expect(macro(1)).toBeGreaterThan(0);
    expect(macro(10)).toBeGreaterThan(macro(5));
    expect(macro(5)).toBeGreaterThan(macro(1));
    expect(macro(99)).toBe(macro(10));
  });
  test('레시피를 적용해도 와이드 위치·접사·렌즈 필터를 유지하고, 레시피 일치 판단은 이 값들을 보지 않는다', () => {
    const recipe = RECIPES[0];
    const kept = { frame: 'wide' as const, wideOffset: -40, macro: { on: true, x: 0.2, y: 0.7, level: 3 }, lens: { nd: 2 as const, cpl: 30, uv: true } };
    const applied = applyRecipe(recipe, { ...DEFAULT_SETTINGS, ...kept });
    expect(applied).toMatchObject(kept);
    expect(matchesRecipe(applied, recipe)).toBe(true);
    expect(applyRecipe(recipe)).toMatchObject({ frame: 'none', wideOffset: 0, macro: DEFAULT_MACRO, lens: DEFAULT_LENS });
  });
});
