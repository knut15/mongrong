import type { FrameStyle } from './frame';
import { IDENTITY_PARAMS, findPreset, type FilmParams, type PresetId, type Rgb } from './preset';

// 강도 적용(REQ-003)과 편집 설정(REQ-002~006).

export type Effects = {
  readonly grain: boolean;
  readonly lightLeak: boolean;
  readonly dateStamp: boolean;
};

/** 효과는 기본으로 모두 끔(effects-off, 처음의 "그레인 기본 켬"을 대체) */
export const DEFAULT_EFFECTS: Effects = { grain: false, lightLeak: false, dateStamp: false };

/** 편집 도구 값(editor-tabs REQ-002). 밝기·대비·채도·색온도는 −100..100, 바랜·비네팅은 0..100 */
export type Adjustments = {
  readonly brightness: number;
  readonly contrast: number;
  readonly saturation: number;
  readonly warmth: number;
  readonly fade: number;
  readonly vignette: number;
  readonly grain: number;
};
export type AdjustmentKey = keyof Adjustments;

export const DEFAULT_ADJUSTMENTS: Adjustments = { brightness: 0, contrast: 0, saturation: 0, warmth: 0, fade: 0, vignette: 0, grain: 0 };

/** 도구별 범위와 셰이더 단위 배율(도구 값 100 = 셰이더 값 scale). 16개 필터 값이 범위 안에 들어오게 정했다 */
export const ADJUSTMENT_RANGES: Record<AdjustmentKey, { readonly min: number; readonly max: number; readonly scale: number }> = {
  brightness: { min: -100, max: 100, scale: 0.6 }, // 노출 ±0.6스톱
  contrast: { min: -100, max: 100, scale: 0.5 },
  saturation: { min: -100, max: 100, scale: 1 }, // 흑백(−1)이 −100
  warmth: { min: -100, max: 100, scale: 1 }, // 석양(0.65)이 +65
  fade: { min: 0, max: 100, scale: 0.3 },
  vignette: { min: 0, max: 100, scale: 0.6 },
  grain: { min: 0, max: 100, scale: 1.5 }, // 굵은 묶음(1.25)이 83
};

export function clampAdjustments(adjust: Adjustments): Adjustments {
  const out = { ...adjust };
  for (const key of Object.keys(ADJUSTMENT_RANGES) as AdjustmentKey[]) {
    const { min, max } = ADJUSTMENT_RANGES[key];
    const v = adjust[key];
    out[key] = Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : 0;
  }
  return out;
}

/** 접사(toy-macro-lens-wide REQ-003). x·y는 사진이 보이는 자리 기준 0..1, level은 흐림 정도 1..10 */
export type Macro = { readonly on: boolean; readonly x: number; readonly y: number; readonly level: number };
export const MACRO_LEVELS = 10;
export const DEFAULT_MACRO: Macro = { on: false, x: 0.5, y: 0.5, level: 6 };

const unit = (v: number, fallback: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback);
export function clampMacro(macro: Macro): Macro {
  const level = Number.isFinite(macro.level) ? Math.min(MACRO_LEVELS, Math.max(1, Math.round(macro.level))) : DEFAULT_MACRO.level;
  return { on: macro.on, x: unit(macro.x, 0.5), y: unit(macro.y, 0.5), level };
}

/** 렌즈 필터(REQ-004). nd는 ND 단계(0은 끔, 1·2·3 = ND2·ND4·ND8), cpl은 회전 각도(0..90, null은 끔) */
export type NdStops = 0 | 1 | 2 | 3;
export type Lens = { readonly nd: NdStops; readonly cpl: number | null; readonly uv: boolean };
export const DEFAULT_LENS: Lens = { nd: 0, cpl: null, uv: false };
/** ND 한 단계가 어둡게 하는 양(스톱). 실제 ND(단계마다 1스톱)는 사진이 거의 검게 나와 1/3로 약하게 한다(2026-11-20 사용자 요청): ND2·ND4·ND8 = 1/3·2/3·1스톱 */
export const ND_STOPS_PER_STEP = 1 / 3;
export function ndStops(lens: Lens): number {
  return lens.nd * ND_STOPS_PER_STEP;
}
export const CPL_MAX = 90;
/** 처음 켰을 때의 값 */
export const ND_FIRST: NdStops = 2;
export const CPL_FIRST = 45;
/** CPL 세기 0..1 */
export function cplAmount(lens: Lens): number {
  return lens.cpl === null || !Number.isFinite(lens.cpl) ? 0 : Math.min(CPL_MAX, Math.max(0, lens.cpl)) / CPL_MAX;
}

/** 켠 렌즈 필터의 이름. 예: ["ND4", "CPL", "UV"] (편집 내역 표시) */
export function lensLabels(lens: Lens): string[] {
  return [lens.nd > 0 ? `ND${2 ** lens.nd}` : null, lens.cpl !== null ? 'CPL' : null, lens.uv ? 'UV' : null].filter((v): v is string => v !== null);
}

/** 와이드 프레임에서 보이는 부분의 위치(REQ-001). −100은 위·왼쪽 끝, 0은 가운데, 100은 아래·오른쪽 끝 */
export function clampWideOffset(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(-100, Math.round(value))) : 0;
}

export type WideBackground = 'white' | 'black';

export type EditSettings = {
  readonly presetId: PresetId;
  /** 0..100 */
  readonly intensity: number;
  readonly effects: Effects;
  readonly adjust: Adjustments;
  /** 사진 프레임(edit-info-frames REQ-003). 기본 없음 */
  readonly frame: FrameStyle;
  readonly wideOffset: number;
  /** 와이드 프레임의 바탕색(frame-strip REQ-002). 다른 프레임에는 쓰지 않는다 */
  readonly wideBackground: WideBackground;
  readonly macro: Macro;
  readonly lens: Lens;
};

/** 필름을 고를 때와 처음 열 때의 강도(default-intensity REQ-001). 레시피는 값을 강도 100 기준으로 맞춰서 100을 쓴다 */
export const DEFAULT_INTENSITY = 70;

export const DEFAULT_SETTINGS: EditSettings = { presetId: 'mongrong', intensity: DEFAULT_INTENSITY, effects: DEFAULT_EFFECTS, adjust: DEFAULT_ADJUSTMENTS, frame: 'none', wideOffset: 0, wideBackground: 'white', macro: DEFAULT_MACRO, lens: DEFAULT_LENS };

/** 원본 비교용(editor-tabs REQ-003): 필터·효과·편집을 모두 뺀 설정 */
export const ORIGINAL_SETTINGS: EditSettings = {
  presetId: 'mongrong',
  intensity: 0,
  effects: { grain: false, lightLeak: false, dateStamp: false },
  adjust: DEFAULT_ADJUSTMENTS,
  frame: 'none',
  wideOffset: 0,
  wideBackground: 'white',
  macro: DEFAULT_MACRO,
  lens: DEFAULT_LENS,
};

export function clampIntensity(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** 강도 0은 IDENTITY_PARAMS, 100은 프리셋 값, 그 사이는 선형 보간 */
export function effectiveParams(params: FilmParams, intensity: number): FilmParams {
  const t = clampIntensity(intensity) / 100;
  const i = IDENTITY_PARAMS;
  return {
    exposure: mix(i.exposure, params.exposure, t),
    contrast: mix(i.contrast, params.contrast, t),
    saturation: mix(i.saturation, params.saturation, t),
    temperature: mix(i.temperature, params.temperature, t),
    tint: mix(i.tint, params.tint, t),
    fade: mix(i.fade, params.fade, t),
    shadowTint: mixRgb(i.shadowTint, params.shadowTint, t),
    shadowStrength: mix(i.shadowStrength, params.shadowStrength, t),
    highlightTint: mixRgb(i.highlightTint, params.highlightTint, t),
    highlightStrength: mix(i.highlightStrength, params.highlightStrength, t),
    vignette: mix(i.vignette, params.vignette, t),
    // 그레인은 강도와 상관없이 필터 고유 값이다(preset-grain REQ-001). 켜고 끄기는 효과 토글이 맡는다
    grain: params.grain,
    grainCells: params.grainCells,
    edgeBlur: mix(i.edgeBlur, params.edgeBlur, t),
    leak: mix(i.leak, params.leak, t),
  };
}

// 편집 도구(preset-edit-values). adjust는 "필터 값에서 직접 바꾼 양"(델타)이다. 0이면 필터 그대로다.
const TOOL_PARAM: Record<AdjustmentKey, 'exposure' | 'contrast' | 'saturation' | 'temperature' | 'fade' | 'vignette' | 'grain'> = {
  brightness: 'exposure',
  contrast: 'contrast',
  saturation: 'saturation',
  warmth: 'temperature',
  fade: 'fade',
  vignette: 'vignette',
  grain: 'grain',
};
const TOOL_KEYS = Object.keys(TOOL_PARAM) as AdjustmentKey[];
const clampTool = (key: AdjustmentKey, v: number) => Math.min(ADJUSTMENT_RANGES[key].max, Math.max(ADJUSTMENT_RANGES[key].min, v));

/** 필터 값을 도구 단위로(강도 100 기준, 반올림 전) */
export function presetToolValues(params: FilmParams): Adjustments {
  const out = { ...DEFAULT_ADJUSTMENTS };
  for (const key of TOOL_KEYS) out[key] = (params[TOOL_PARAM[key]] / ADJUSTMENT_RANGES[key].scale) * 100;
  return out;
}

/** [편집]에 보이는 값 = round(필터 값 × 강도) + 직접 바꾼 양, 범위로 자름 */
export function toolValues(params: FilmParams, intensity: number, adjust: Adjustments): Adjustments {
  const base = presetToolValues(params);
  const t = clampIntensity(intensity) / 100;
  /** 그레인은 강도를 곱하지 않는다 */
  const scaleOf = (key: AdjustmentKey) => (key === 'grain' ? 1 : t);
  const d = clampDeltas(adjust);
  const out = { ...DEFAULT_ADJUSTMENTS };
  for (const key of TOOL_KEYS) out[key] = clampTool(key, Math.round(base[key] * scaleOf(key)) + d[key]);
  return out;
}

/** [편집]에서 보이는 값을 shown으로 바꿀 때 저장할 직접 바꾼 양 */
export function deltaFor(params: FilmParams, intensity: number, key: AdjustmentKey, shown: number): number {
  const t = key === 'grain' ? 1 : clampIntensity(intensity) / 100;
  return Math.round(clampTool(key, shown)) - Math.round(presetToolValues(params)[key] * t);
}

/** 직접 바꾼 양은 도구 폭(−200..200) 안에서 정수로 */
function clampDeltas(adjust: Adjustments): Adjustments {
  const out = { ...DEFAULT_ADJUSTMENTS };
  for (const key of TOOL_KEYS) {
    const v = adjust[key];
    out[key] = Number.isFinite(v) ? Math.min(200, Math.max(-200, Math.round(v))) : 0;
  }
  return out;
}

/**
 * 최종 셰이더 값. 도구가 있는 6개 차원은 [편집]에 보이는 값에서, 나머지(색조·섀도/하이라이트 색)는 강도만 반영한 필터 값에서 온다.
 * 직접 바꾸지 않았으면 필터만의 값과 정수 눈금 차이(0.01 이하)만 다르다.
 */
export function finalParams(params: FilmParams, intensity: number, adjust: Adjustments): FilmParams {
  const base = effectiveParams(params, intensity);
  const shown = toolValues(params, intensity, adjust);
  const out: { -readonly [K in keyof FilmParams]: FilmParams[K] } = { ...base };
  for (const key of TOOL_KEYS) out[TOOL_PARAM[key]] = (shown[key] / 100) * ADJUSTMENT_RANGES[key].scale;
  return out;
}

/** 토이 필름 가장자리 흐림의 세기(사진 긴 변 대비 흐림 시그마) */
export const EDGE_BLUR_SHARE = 0.008;
const MACRO_BLUR_MIN = 0.004;
const MACRO_BLUR_MAX = 0.025;

/**
 * 흐린 이미지를 만들 때의 시그마(사진 긴 변 대비). 0이면 흐림이 없어 만들지 않는다.
 * 접사가 켜져 있으면 단계에 따라, 아니면 필름이 가장자리 흐림을 쓰는 경우에만 고정 값이다.
 */
export function blurShare(settings: EditSettings): number {
  if (settings.macro.on) return MACRO_BLUR_MIN + ((clampMacro(settings.macro).level - 1) / (MACRO_LEVELS - 1)) * (MACRO_BLUR_MAX - MACRO_BLUR_MIN);
  return effectiveParams(findPreset(settings.presetId).params, settings.intensity).edgeBlur > 0 ? EDGE_BLUR_SHARE : 0;
}

/** 사진마다 고정된 그레인 시드(0..1). 같은 사진·설정이면 미리보기와 저장 결과의 입자 무늬가 같다(REQ-004) */
export function grainSeed(photoId: string): number {
  let h = 0x811c9dc5;
  for (let k = 0; k < photoId.length; k++) {
    h ^= photoId.charCodeAt(k);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h / 0x100000000;
}
