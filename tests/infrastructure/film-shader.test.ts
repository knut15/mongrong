/**
 * @jest-environment node
 */
// 실제 SkSL을 CanvasKit(react-native-skia 웹 빌드가 쓰는 Skia)으로 컴파일·렌더해 픽셀을 본다(TASK-003).
import CanvasKitInit, { type CanvasKit, type Image } from 'canvaskit-wasm';

import { DEFAULT_LENS, DEFAULT_MACRO, DEFAULT_SETTINGS, FILM_PRESETS, ORIGINAL_SETTINGS, RECIPES, applyRecipe, blurShare, type EditSettings } from '../../src/domain';
import { STAMP_COLOR, dateStampRects } from '../../src/infrastructure/render/date-stamp-geometry';
import { FILM_UNIFORMS, filmShaderSource } from '../../src/infrastructure/render/film-shader';
import { filmUniforms, flattenUniforms } from '../../src/infrastructure/render/uniforms';

let ck: CanvasKit;
beforeAll(async () => {
  ck = await CanvasKitInit();
});

const W = 320;
const H = 240;
const off: EditSettings = { ...DEFAULT_SETTINGS, intensity: 0, effects: { grain: false, lightLeak: false, dateStamp: false } };

/** 가로로 밝기가 변하는 색 그라데이션 테스트 사진 */
function source(): { image: Image; pixels: Uint8Array } {
  const s = ck.MakeSurface(W, H)!;
  const c = s.getCanvas();
  const paint = new ck.Paint();
  for (let x = 0; x < W; x++) {
    paint.setColor(ck.Color(Math.round((x / (W - 1)) * 255), 120, 255 - Math.round((x / (W - 1)) * 200), 1));
    c.drawRect(ck.XYWHRect(x, 0, 1, H), paint);
  }
  const image = s.makeImageSnapshot();
  return { image, pixels: read(image) };
}

function read(image: Image): Uint8Array {
  return image.readPixels(0, 0, { width: W, height: H, colorType: ck.ColorType.RGBA_8888, alphaType: ck.AlphaType.Unpremul, colorSpace: ck.ColorSpace.SRGB }) as Uint8Array;
}

/** photoScale: 셰이더가 보는 사진 크기 배율. 1600px 미리보기처럼 큰 사진의 입자 크기를 재현할 때 쓴다 */
function render(settings: EditSettings, seed = 0.25, stamp: string | null = null, from: () => { image: Image } = source, photoScale = 1): Uint8Array {
  const { image } = from();
  const effect = ck.RuntimeEffect.Make(filmShaderSource);
  if (!effect) throw new Error('SkSL compile failed');
  const rect = { x: 0, y: 0, width: W * photoScale, height: H * photoScale };
  const shaderOf = (img: Image) => img.makeShaderOptions(ck.TileMode.Clamp, ck.TileMode.Clamp, ck.FilterMode.Nearest, ck.MipmapMode.None);
  const s = ck.MakeSurface(W, H)!;
  const paint = new ck.Paint();
  // 렌더러(makeBlurred)와 같은 규칙: 흐림 세기가 0이면 원본을 둘째 자식으로 넘긴다
  const share = blurShare(settings);
  paint.setShader(effect.makeShaderWithChildren(flattenUniforms(filmUniforms(settings, seed, rect)), [shaderOf(image), shaderOf(share > 0 ? blurredImage(image, share) : image)]));
  s.getCanvas().drawRect(ck.XYWHRect(0, 0, W, H), paint);
  if (stamp) {
    const sp = new ck.Paint();
    sp.setColor(ck.Color4f(STAMP_COLOR[0], STAMP_COLOR[1], STAMP_COLOR[2], 1));
    for (const r of dateStampRects(stamp, rect)) s.getCanvas().drawRect(ck.XYWHRect(r.x, r.y, r.width, r.height), sp);
  }
  return read(s.makeImageSnapshot());
}

/** 렌더러의 makeBlurred와 같은 방법(레이어에 흐림 필터)으로 만든 흐린 사진 */
function blurredImage(image: Image, share: number): Image {
  const s = ck.MakeSurface(W, H)!;
  const soft = new ck.Paint();
  const sigma = share * Math.max(W, H);
  soft.setImageFilter(ck.ImageFilter.MakeBlur(sigma, sigma, ck.TileMode.Clamp, null));
  s.getCanvas().saveLayer(soft);
  s.getCanvas().drawImage(image, 0, 0, null);
  s.getCanvas().restore();
  return s.makeImageSnapshot();
}

const maxDiff = (a: Uint8Array, b: Uint8Array) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
const px = (p: Uint8Array, x: number, y: number) => Array.from(p.slice((y * W + x) * 4, (y * W + x) * 4 + 4));

test('uniform 개수가 SkSL 선언과 같다', () => {
  const effect = ck.RuntimeEffect.Make(filmShaderSource)!;
  expect(effect.getUniformFloatCount()).toBe(FILM_UNIFORMS.reduce((n, [, k]) => n + k, 0));
  expect(flattenUniforms(filmUniforms(DEFAULT_SETTINGS, 0, { x: 0, y: 0, width: 1, height: 1 }))).toHaveLength(effect.getUniformFloatCount());
});

test('강도 0·효과 끔이면 19개 프리셋 모두 입력과 픽셀 차 1/255 이하(AC-006, more-presets AC-003)', () => {
  const { pixels } = source();
  for (const p of FILM_PRESETS) expect(maxDiff(render({ ...off, presetId: p.id }), pixels)).toBeLessThanOrEqual(1);
});

test('강도 100이면 프리셋마다 결과가 원본·서로와 다르다(AC-005)', () => {
  const { pixels } = source();
  const outs = FILM_PRESETS.map((p) => render({ ...off, presetId: p.id, intensity: 100 }));
  for (const o of outs) expect(maxDiff(o, pixels)).toBeGreaterThan(8);
  // 19개 중 어떤 두 프리셋도 같은 결과를 내지 않는다(more-presets AC-002)
  for (let i = 0; i < outs.length; i++) {
    for (let j = i + 1; j < outs.length; j++) {
      expect({ pair: `${FILM_PRESETS[i].id}/${FILM_PRESETS[j].id}`, diff: maxDiff(outs[i], outs[j]) > 4 }).toEqual({ pair: `${FILM_PRESETS[i].id}/${FILM_PRESETS[j].id}`, diff: true });
    }
  }
});

/** 색이 없는 회색 그라데이션. 색 방향은 원래 색이 치우치지 않은 사진에서 잰다 */
function gray(): { image: Image } {
  const s = ck.MakeSurface(W, H)!;
  const paint = new ck.Paint();
  for (let x = 0; x < W; x++) {
    const v = Math.round(40 + (x / (W - 1)) * 180);
    paint.setColor(ck.Color(v, v, v, 1));
    s.getCanvas().drawRect(ck.XYWHRect(x, 0, 1, H), paint);
  }
  return { image: s.makeImageSnapshot() };
}

/** 비네팅이 없는 가운데 영역의 평균 R−B(따뜻할수록 크다) */
function warmth(p: Uint8Array): number {
  let sum = 0, n = 0;
  for (let y = Math.floor(H * 0.35); y < H * 0.65; y++) for (let x = Math.floor(W * 0.35); x < W * 0.65; x++) {
    const [R, , B] = px(p, x, y);
    sum += R - B; n++;
  }
  return sum / n;
}

test('장면 이름에 맞는 색 방향: 석양·카페·가을은 따뜻하게, 겨울·새벽·바다는 차갑게(more-presets AC-004)', () => {
  const at = (id: EditSettings['presetId']) => warmth(render({ ...off, presetId: id, intensity: 100 }, 0.25, null, gray));
  const base = warmth(render(off, 0.25, null, gray));
  expect(Math.abs(base)).toBeLessThanOrEqual(1);
  for (const id of ['sunset', 'cafe', 'autumn'] as const) expect({ id, warmer: at(id) - base > 8 }).toEqual({ id, warmer: true });
  for (const id of ['winter', 'dawn', 'sea'] as const) expect({ id, cooler: base - at(id) > 8 }).toEqual({ id, cooler: true });
});

test('흑백 프리셋은 R=G=B다', () => {
  const o = render({ ...off, presetId: 'mono', intensity: 100 });
  for (let i = 0; i < o.length; i += 4) {
    expect(Math.abs(o[i] - o[i + 1])).toBeLessThanOrEqual(1);
    expect(Math.abs(o[i + 1] - o[i + 2])).toBeLessThanOrEqual(1);
  }
});

test('그레인을 켜면 픽셀이 바뀌고 같은 시드는 같은 무늬, 다른 시드는 다른 무늬(AC-008, AC-009)', () => {
  const grain = { ...off, effects: { ...off.effects, grain: true } };
  const a = render(grain, 0.25);
  expect(maxDiff(a, render(off))).toBeGreaterThan(3);
  expect(maxDiff(a, render(grain, 0.25))).toBe(0);
  expect(maxDiff(a, render(grain, 0.75))).toBeGreaterThan(3);
});

test('빛샘을 켜면 오른쪽 위 가장자리의 빨강이 늘고 왼쪽 아래는 그대로다(AC-008)', () => {
  const base = render(off);
  const leak = render({ ...off, effects: { ...off.effects, lightLeak: true } });
  expect(px(leak, W - 2, 4)[0] - px(base, W - 2, 4)[0]).toBeGreaterThan(0);
  expect(px(leak, W - 10, 6)[1] - px(base, W - 10, 6)[1]).toBeGreaterThan(5);
  expect(maxDiff(Uint8Array.from(px(leak, 1, H - 2)), Uint8Array.from(px(base, 1, H - 2)))).toBe(0);
});

test("날짜 각인은 오른쪽 아래에 주황 픽셀을 남기고 왼쪽 위에는 없다(AC-010)", () => {
  const o = render(off, 0, "'24 03 05");
  const rects = dateStampRects("'24 03 05", { x: 0, y: 0, width: W, height: H });
  expect(rects.length).toBeGreaterThan(20);
  for (const r of rects) {
    expect(r.x).toBeGreaterThan(W / 3);
    expect(r.y + r.height).toBeLessThanOrEqual(H);
  }
  // 각인 영역을 훑어 주황 픽셀(R 높음, B 낮음)을 찾는다
  let orange = 0;
  for (let y = Math.floor(H * 0.75); y < H; y++) for (let x = Math.floor(W * 0.5); x < W; x++) {
    const [R, G, B] = px(o, x, y);
    if (R > 230 && G > 110 && G < 170 && B < 60) orange++;
  }
  expect(orange).toBeGreaterThan(0);
  expect(px(o, 1, 1)).toEqual(px(render(off), 1, 1));
});

/** 가운데 영역의 평균 밝기 */
function meanLuma(p: Uint8Array): number {
  let sum = 0, n = 0;
  for (let y = Math.floor(H * 0.35); y < H * 0.65; y++) for (let x = Math.floor(W * 0.35); x < W * 0.65; x++) {
    const [R, G, B] = px(p, x, y);
    sum += 0.2126 * R + 0.7152 * G + 0.0722 * B; n++;
  }
  return sum / n;
}

test('편집 도구: 밝기 +50은 더 밝고 −50은 더 어둡다(editor-tabs AC-004)', () => {
  const base = meanLuma(render(off, 0.25, null, gray));
  const brighter = meanLuma(render({ ...off, adjust: { ...off.adjust, brightness: 50 } }, 0.25, null, gray));
  const darker = meanLuma(render({ ...off, adjust: { ...off.adjust, brightness: -50 } }, 0.25, null, gray));
  expect(brighter - base).toBeGreaterThan(10);
  expect(base - darker).toBeGreaterThan(10);
});

test('편집 도구: 강도 0이어도 대비 +40이 결과를 바꾼다(editor-tabs AC-007)', () => {
  const { pixels } = source();
  expect(maxDiff(render({ ...off, adjust: { ...off.adjust, contrast: 40 } }), pixels)).toBeGreaterThan(8);
});

test('좌우 비교: 분할 0.4의 왼쪽은 원본 픽셀, 오른쪽은 필터 픽셀(compare-gauge AC-004)', () => {
  const { pixels } = source();
  const settings: EditSettings = { ...DEFAULT_SETTINGS, presetId: 'mono', intensity: 100 };
  const filtered = render(settings);
  const original = render(ORIGINAL_SETTINGS);
  // drawFilmSplit과 같은 순서: 전체를 필터로, 왼쪽 40%만 원본 설정으로 덧그린 결과를 줄 단위로 합친다
  const cut = Math.round(W * 0.4);
  const composed = new Uint8Array(filtered);
  for (let y = 0; y < H; y++) for (let x = 0; x < cut; x++) for (let k = 0; k < 4; k++) composed[(y * W + x) * 4 + k] = original[(y * W + x) * 4 + k];
  const strip = (p: Uint8Array, from: number, to: number) => { const out: number[] = []; for (let y = 0; y < H; y += 8) for (let x = from; x < to; x += 4) out.push(...px(p, x, y)); return Uint8Array.from(out); };
  expect(maxDiff(strip(composed, 0, cut), strip(pixels, 0, cut))).toBeLessThanOrEqual(1);
  expect(maxDiff(strip(composed, cut, W), strip(pixels, cut, W))).toBeGreaterThan(8);
});

/** 그레인만 켰을 때와 껐을 때의 평균 픽셀 차이(그레인 세기) */
function grainEnergy(presetId: EditSettings['presetId'], extra: Partial<EditSettings> = {}): number {
  const on = render({ ...off, presetId, intensity: 0, effects: { ...off.effects, grain: true }, ...extra }, 0.25, null, gray);
  const offImg = render({ ...off, presetId, intensity: 0, ...extra }, 0.25, null, gray);
  let sum = 0;
  for (let i = 0; i < on.length; i += 4) sum += Math.abs(on[i] - offImg[i]);
  return sum / (on.length / 4);
}

test('필터별 그레인 세기: 흑백 > 몽롱 > 아침(preset-grain AC-002)', () => {
  const [mono, mongrong, morning] = [grainEnergy('mono'), grainEnergy('mongrong'), grainEnergy('morning')];
  expect(mono).toBeGreaterThan(mongrong * 1.2);
  expect(mongrong).toBeGreaterThan(morning * 1.2);
});

test('입자 크기: 굵은 입자는 이웃 픽셀이 같은 값인 비율이 더 높다(preset-grain AC-003)', () => {
  // 같은 세기에서 입자 칸 수만 다르게: 흑백(520칸)과 아침(1300칸)을 그레인 편집 값으로 세기를 맞춘다
  const sameRun = (id: EditSettings['presetId'], grainTool: number) => {
    // 긴 변 1600px 사진으로 보이게 해서(배율 5) 굵은 입자 약 3px, 고운 입자 약 1.2px가 되게 한다
    const img = render({ ...off, presetId: id, intensity: 0, effects: { ...off.effects, grain: true }, adjust: { ...off.adjust, grain: grainTool } }, 0.25, null, gray, 5);
    let same = 0, n = 0;
    for (let y = 0; y < H; y += 3) for (let x = 0; x < W - 1; x++) { n++; if (px(img, x, y)[0] === px(img, x + 1, y)[0]) same++; }
    return same / n;
  };
  expect(sameRun('mono', 0)).toBeGreaterThan(sameRun('morning', 53));
});

test('그레인 효과를 끄면 편집 그레인 값과 상관없이 입자가 없다(preset-grain AC-006)', () => {
  const u = filmUniforms({ ...DEFAULT_SETTINGS, effects: { ...DEFAULT_SETTINGS.effects, grain: false }, adjust: { ...DEFAULT_SETTINGS.adjust, grain: 80 } }, 0.5, { x: 0, y: 0, width: 10, height: 10 });
  expect(u.grainAmount).toBe(0);
  expect(maxDiff(render({ ...off, presetId: 'mono', adjust: { ...off.adjust, grain: 80 } }), source().pixels)).toBeLessThanOrEqual(1);
});

test('레시피 57개는 같은 사진에서 모든 쌍(1596개)이 서로 다르다(recipes AC-003, recipes-per-film AC-002)', () => {
  // 실제 사진처럼 색이 섞인 기본 테스트 이미지에 그레인 시드를 고정해 렌더한다
  const outs = RECIPES.map((r) => render(applyRecipe(r), 0.25));
  const similar: string[] = [];
  for (let i = 0; i < outs.length; i++) for (let j = i + 1; j < outs.length; j++) if (maxDiff(outs[i], outs[j]) <= 6) similar.push(`${RECIPES[i].id}/${RECIPES[j].id}`);
  expect(similar).toEqual([]);
});

// ── toy-macro-lens-wide: 토이 필름, 접사, 렌즈 필터 ──────────────────────────

/** 2px 간격 흑백 세로 줄무늬. 흐려지면 이웃 픽셀의 차이가 줄어든다 */
function stripes(): { image: Image } {
  const s = ck.MakeSurface(W, H)!;
  const paint = new ck.Paint();
  for (let x = 0; x < W; x++) {
    const v = Math.floor(x / 2) % 2 ? 200 : 60;
    paint.setColor(ck.Color(v, v, v, 1));
    s.getCanvas().drawRect(ck.XYWHRect(x, 0, 1, H), paint);
  }
  return { image: s.makeImageSnapshot() };
}
/** 한 가지 색으로 채운 사진 */
const flat = (r: number, g: number, b: number) => (): { image: Image } => {
  const s = ck.MakeSurface(W, H)!;
  const paint = new ck.Paint();
  paint.setColor(ck.Color(r, g, b, 1));
  s.getCanvas().drawRect(ck.XYWHRect(0, 0, W, H), paint);
  return { image: s.makeImageSnapshot() };
};
/** (cx, cy) 둘레 가로 12px에서 이웃 픽셀 밝기 차이의 평균(선명할수록 크다) */
function sharpness(p: Uint8Array, cx: number, cy: number): number {
  let sum = 0;
  for (let x = cx - 6; x < cx + 6; x++) sum += Math.abs(px(p, x, cy)[1] - px(p, x + 1, cy)[1]);
  return sum / 12;
}
const luma = ([R, G, B]: number[]) => 0.2126 * R + 0.7152 * G + 0.0722 * B;
const center = [W / 2, H / 2] as const;

describe('토이 필름(toy-macro-lens-wide AC-005)', () => {
  const toy = (id: EditSettings['presetId'], from = stripes) => render({ ...off, presetId: id, intensity: 100 }, 0.25, null, from);
  test('세 필름 모두 가장자리가 가운데보다 어둡고 흐리다', () => {
    for (const id of ['toyColor', 'toyMono', 'toyCross'] as const) {
      const flatOut = toy(id, flat(128, 128, 128));
      expect({ id, darker: luma(px(flatOut, 3, 3)) < luma(px(flatOut, ...center)) - 20 }).toEqual({ id, darker: true });
      const o = toy(id);
      expect({ id, softer: sharpness(o, 12, 6) < sharpness(o, ...center) * 0.5 }).toEqual({ id, softer: true });
    }
  });
  test('토이 컬러는 빛샘 효과를 켜지 않아도 오른쪽 위가 붉고, 토이 흑백은 무채색이다', () => {
    const color = toy('toyColor', flat(128, 128, 128));
    const [r1, , b1] = px(color, W - 6, 30);
    const [r0, , b0] = px(color, 6, H - 30);
    expect(r1 - b1).toBeGreaterThan(r0 - b0 + 15);
    const mono = toy('toyMono', source);
    for (let i = 0; i < mono.length; i += 4) {
      expect(Math.abs(mono[i] - mono[i + 1])).toBeLessThanOrEqual(1);
      expect(Math.abs(mono[i + 1] - mono[i + 2])).toBeLessThanOrEqual(1);
    }
  });
});

describe('접사(toy-macro-lens-wide AC-008)', () => {
  const macro = (x: number, y: number, level = 6) => render({ ...off, macro: { on: true, x, y, level } }, 0.25, null, stripes);
  test('초점 자리 픽셀은 접사를 끈 결과와 같고, 먼 자리는 흐려진다', () => {
    const base = render(off, 0.25, null, stripes);
    const o = macro(0.25, 0.5);
    const at = [W * 0.25, H / 2] as const;
    for (let x = at[0] - 6; x <= at[0] + 6; x++) expect(px(o, x, at[1])).toEqual(px(base, x, at[1]));
    expect(sharpness(o, W - 20, H / 2)).toBeLessThan(sharpness(base, W - 20, H / 2) * 0.3);
  });
  test('초점을 옮기면 선명한 자리가 따라간다', () => {
    const left = macro(0.2, 0.5);
    const right = macro(0.8, 0.5);
    expect(sharpness(left, W * 0.2, H / 2)).toBeGreaterThan(sharpness(left, W * 0.8, H / 2) * 3);
    expect(sharpness(right, W * 0.8, H / 2)).toBeGreaterThan(sharpness(right, W * 0.2, H / 2) * 3);
  });
  test('단계가 클수록 먼 자리가 더 흐리다', () => {
    const far = (level: number) => sharpness(macro(0.1, 0.5, level), W - 20, H / 2);
    expect(far(1)).toBeGreaterThan(far(10));
  });
  test('접사를 끄면 초점 위치·단계와 상관없이 입력 그대로다', () => {
    expect(maxDiff(render({ ...off, macro: { ...DEFAULT_MACRO, x: 0.1, y: 0.9, level: 10 } }), source().pixels)).toBeLessThanOrEqual(1);
  });
});

describe('렌즈 필터(toy-macro-lens-wide AC-009~011)', () => {
  const lens = (l: Partial<EditSettings['lens']>, from: () => { image: Image } = source) => render({ ...off, lens: { ...DEFAULT_LENS, ...l } }, 0.25, null, from);
  test('ND2·ND4·ND8은 밝기를 1/3·2/3·1스톱 줄인다(ND8이 절반)', () => {
    const base = px(lens({}, flat(200, 200, 200)), ...center)[0];
    expect(base).toBe(200);
    for (const nd of [1, 2, 3] as const) expect(Math.abs(px(lens({ nd }, flat(200, 200, 200)), ...center)[0] - 200 / 2 ** (nd / 3))).toBeLessThanOrEqual(1);
    expect(px(lens({ nd: 3 }, flat(200, 200, 200)), ...center)[0]).toBe(100);
  });
  test('CPL 0도는 끈 것과 같고, 90도는 파란 영역을 어둡고 진하게, 밝은 무채색 영역을 어둡게 한다', () => {
    expect(maxDiff(lens({ cpl: 0 }), source().pixels)).toBeLessThanOrEqual(1);
    const sky = flat(110, 160, 235);
    const [r0, g0, b0] = px(lens({}, sky), ...center);
    const [r1, g1, b1] = px(lens({ cpl: 90 }, sky), ...center);
    expect(luma([r1, g1, b1])).toBeLessThan(luma([r0, g0, b0]) - 10);
    expect(b1 - r1).toBeGreaterThan(b0 - r0 + 10);
    const glare = flat(245, 245, 245);
    expect(px(lens({ cpl: 90 }, glare), ...center)[1]).toBeLessThan(px(lens({}, glare), ...center)[1] - 20);
    // 중간 밝기의 무채색은 그대로다
    expect(px(lens({ cpl: 90 }, flat(120, 120, 120)), ...center)).toEqual(px(lens({}, flat(120, 120, 120)), ...center));
  });
  test('UV는 어두운 영역을 더 어둡게 하고 파란 채널을 줄인다', () => {
    const dark = flat(40, 40, 40);
    expect(px(lens({ uv: true }, dark), ...center)[1]).toBeLessThan(px(lens({}, dark), ...center)[1]);
    const mid = flat(150, 150, 150);
    const [r, , b] = px(lens({ uv: true }, mid), ...center);
    expect(r - b).toBeGreaterThanOrEqual(4);
  });
  test('세 필터를 모두 끄면 입력 그대로이고, 함께 켜면 각각 켠 것과 다른 결과다', () => {
    expect(maxDiff(lens({}), source().pixels)).toBeLessThanOrEqual(1);
    const all = lens({ nd: 1, cpl: 60, uv: true });
    for (const one of [lens({ nd: 1 }), lens({ cpl: 60 }), lens({ uv: true })]) expect(maxDiff(all, one)).toBeGreaterThan(2);
  });
  test('렌즈 필터는 필름 강도와 상관없이 적용된다', () => {
    const u = filmUniforms({ ...DEFAULT_SETTINGS, intensity: 0, lens: { nd: 3, cpl: 90, uv: true } }, 0, { x: 0, y: 0, width: 1, height: 1 });
    expect([u.ndStops, u.cpl, u.uvFilter]).toEqual([1, 1, 1]);
  });
});
