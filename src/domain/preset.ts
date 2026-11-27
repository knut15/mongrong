// 필름 프리셋과 색 보정 값(PRD REQ-002). 값은 셰이더가 쓰는 단위다.
// exposure: 노출(스톱, -1..1), contrast·saturation: 0이 원본인 증감(-1..1),
// temperature·tint: 색온도·색조 이동(-1..1), fade: 검은색을 들어 올리는 양(0..1),
// shadowTint·highlightTint: 섀도/하이라이트에 섞을 색(RGB 0..1)과 강도(0..1), vignette: 가장자리 어둡게(0..1),
// grain: 입자 세기(0..1.5), grainCells: 사진 긴 변을 나누는 입자 칸 수(작을수록 굵다). preset-grain
// edgeBlur: 가장자리로 갈수록 흐린 이미지를 섞는 양(0..1), leak: 필름 자체의 빛샘(0..1). 토이 필름(toy-macro-lens-wide REQ-002)

export type Rgb = readonly [number, number, number];

export type FilmParams = {
  readonly exposure: number;
  readonly contrast: number;
  readonly saturation: number;
  readonly temperature: number;
  readonly tint: number;
  readonly fade: number;
  readonly shadowTint: Rgb;
  readonly shadowStrength: number;
  readonly highlightTint: Rgb;
  readonly highlightStrength: number;
  readonly vignette: number;
  readonly grain: number;
  readonly grainCells: number;
  readonly edgeBlur: number;
  readonly leak: number;
};

export type PresetId =
  | 'mongrong' | 'dawn' | 'morning' | 'afternoon' | 'sunset' | 'night'
  | 'spring' | 'summer' | 'autumn' | 'winter'
  | 'cafe' | 'food' | 'japan' | 'sea'
  | 'mono' | 'faded'
  | 'toyColor' | 'toyMono' | 'toyCross';

export type FilmPreset = {
  readonly id: PresetId;
  readonly name: string;
  readonly params: FilmParams;
};

/** 원본과 같은 결과를 내는 값. 강도 0일 때 이 값이 된다 */
export const IDENTITY_PARAMS: FilmParams = {
  exposure: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  fade: 0,
  shadowTint: [0, 0, 0],
  shadowStrength: 0,
  highlightTint: [1, 1, 1],
  highlightStrength: 0,
  vignette: 0,
  grain: 0,
  grainCells: 900,
  edgeBlur: 0,
  leak: 0,
};

/** 필름 입자 묶음(preset-grain REQ-001): 고감도처럼 굵고 많게 / 중간 / 곱고 적게 */
export const GRAIN_COARSE = { grain: 1.25, grainCells: 520 } as const;
export const GRAIN_MEDIUM = { grain: 0.85, grainCells: 850 } as const;
export const GRAIN_FINE = { grain: 0.45, grainCells: 1300 } as const;
type Grain = typeof GRAIN_COARSE | typeof GRAIN_MEDIUM | typeof GRAIN_FINE;

const preset = (id: PresetId, name: string, grain: Grain, params: Partial<FilmParams>): FilmPreset => ({
  id,
  name,
  params: { ...IDENTITY_PARAMS, ...params, ...grain },
});

/** 19개(docs/prd/more-presets.md 16개 + toy-macro-lens-wide 토이 3개). 순서가 화면 목록 순서이고 첫 번째가 기본 선택이다.
 *  시간 → 계절 → 장면 → 고전 → 토이 순서. 색온도 +는 따뜻하게, 색조 +는 마젠타 쪽이다(셰이더식). */
export const FILM_PRESETS: readonly FilmPreset[] = [
  // 시간
  preset('mongrong', '몽롱', GRAIN_MEDIUM, { exposure: 0.1, contrast: -0.15, saturation: -0.1, temperature: 0.25, fade: 0.12, highlightTint: [1, 0.85, 0.7], highlightStrength: 0.25, vignette: 0.3 }),
  preset('dawn', 'Blue Hour', GRAIN_MEDIUM, { exposure: -0.05, contrast: 0.05, saturation: -0.2, temperature: -0.3, tint: 0.05, fade: 0.06, shadowTint: [0.1, 0.25, 0.45], shadowStrength: 0.35, vignette: 0.25 }),
  preset('morning', 'Milk Light', GRAIN_FINE, { exposure: 0.14, contrast: 0.05, saturation: 0.08, temperature: 0.03, tint: -0.03, fade: 0.04, highlightTint: [1, 1, 0.92], highlightStrength: 0.12, vignette: 0.08 }),
  preset('afternoon', 'Honey Noon', GRAIN_FINE, { exposure: 0.08, contrast: 0.08, saturation: 0.05, temperature: 0.35, fade: 0.05, highlightTint: [1, 0.9, 0.55], highlightStrength: 0.35, vignette: 0.2 }),
  preset('sunset', 'Low Sun', GRAIN_MEDIUM, { exposure: -0.1, contrast: 0.22, saturation: 0.25, temperature: 0.65, tint: 0.22, shadowTint: [0.35, 0.08, 0.28], shadowStrength: 0.4, highlightTint: [1, 0.6, 0.35], highlightStrength: 0.5, vignette: 0.4 }),
  preset('night', 'Neon Night', GRAIN_COARSE, { exposure: -0.28, contrast: 0.25, saturation: -0.2, temperature: -0.28, shadowTint: [0.03, 0.08, 0.3], shadowStrength: 0.5, highlightTint: [1, 0.85, 0.6], highlightStrength: 0.22, vignette: 0.5 }),
  // 계절
  preset('spring', 'Petal', GRAIN_FINE, { exposure: 0.12, contrast: -0.12, saturation: 0.05, temperature: 0.04, tint: 0.12, fade: 0.1, shadowTint: [0.25, 0.35, 0.25], shadowStrength: 0.2, highlightTint: [1, 0.88, 0.92], highlightStrength: 0.3, vignette: 0.1 }),
  preset('summer', 'Salt Air', GRAIN_FINE, { exposure: 0.05, contrast: 0.2, saturation: 0.3, temperature: 0.1, tint: -0.05, shadowTint: [0.05, 0.3, 0.3], shadowStrength: 0.15, vignette: 0.15 }),
  preset('autumn', 'Amber', GRAIN_MEDIUM, { exposure: 0.02, contrast: 0.1, saturation: 0.1, temperature: 0.32, tint: 0.03, shadowTint: [0.3, 0.15, 0.05], shadowStrength: 0.3, highlightTint: [1, 0.8, 0.5], highlightStrength: 0.25, vignette: 0.25 }),
  preset('winter', 'Frost', GRAIN_FINE, { exposure: 0.08, contrast: 0.02, saturation: -0.3, temperature: -0.35, fade: 0.1, shadowTint: [0.15, 0.25, 0.4], shadowStrength: 0.3, highlightTint: [0.9, 0.95, 1], highlightStrength: 0.2, vignette: 0.12 }),
  // 장면
  preset('cafe', 'Latte', GRAIN_MEDIUM, { exposure: 0.02, contrast: -0.05, saturation: -0.15, temperature: 0.3, tint: 0.05, fade: 0.08, shadowTint: [0.35, 0.22, 0.12], shadowStrength: 0.3, highlightTint: [1, 0.92, 0.8], highlightStrength: 0.2, vignette: 0.3 }),
  preset('food', 'Table', GRAIN_FINE, { exposure: 0.12, contrast: 0.12, saturation: 0.25, temperature: 0.18, highlightTint: [1, 0.95, 0.85], highlightStrength: 0.15, vignette: 0.1 }),
  preset('japan', 'Soft Tokyo', GRAIN_FINE, { exposure: 0.2, contrast: -0.25, saturation: -0.25, temperature: -0.08, tint: -0.08, fade: 0.15, shadowTint: [0.2, 0.4, 0.4], shadowStrength: 0.3, highlightTint: [0.95, 1, 1], highlightStrength: 0.15, vignette: 0.05 }),
  preset('sea', 'Seaside', GRAIN_FINE, { exposure: 0.05, contrast: 0.08, saturation: 0.15, temperature: -0.15, tint: -0.05, shadowTint: [0, 0.25, 0.35], shadowStrength: 0.3, highlightTint: [0.9, 1, 1], highlightStrength: 0.15, vignette: 0.15 }),
  // 고전
  preset('mono', 'Silver', GRAIN_COARSE, { contrast: 0.25, saturation: -1, fade: 0.04, vignette: 0.35 }),
  preset('faded', 'Old Print', GRAIN_COARSE, { exposure: 0.05, contrast: -0.3, saturation: -0.35, temperature: 0.05, fade: 0.22, shadowTint: [0.25, 0.2, 0.3], shadowStrength: 0.2, vignette: 0.1 }),
  // 토이 카메라: 강한 비네팅과 가장자리 흐림이 공통이다
  preset('toyColor', 'Toy Pop', GRAIN_COARSE, { exposure: 0.05, contrast: 0.35, saturation: -0.2, temperature: 0.15, tint: 0.05, fade: 0.06, shadowTint: [0.1, 0.2, 0.15], shadowStrength: 0.25, highlightTint: [1, 0.9, 0.7], highlightStrength: 0.3, vignette: 0.6, edgeBlur: 1, leak: 0.5 }),
  preset('toyMono', 'Toy Grey', GRAIN_COARSE, { exposure: -0.05, contrast: 0.45, saturation: -1, fade: 0.03, vignette: 0.6, edgeBlur: 1 }),
  preset('toyCross', 'Toy Cross', GRAIN_MEDIUM, { exposure: 0.05, contrast: 0.4, saturation: 0.45, temperature: -0.1, tint: -0.15, shadowTint: [0, 0.35, 0.4], shadowStrength: 0.55, highlightTint: [1, 0.95, 0.45], highlightStrength: 0.5, vignette: 0.55, edgeBlur: 0.9 }),
];

/** 새로 들어온 필름. 칩에 '새' 표시를 붙인다 */
export const NEW_PRESETS: readonly PresetId[] = ['toyColor', 'toyMono', 'toyCross'];

export function findPreset(id: PresetId): FilmPreset {
  const found = FILM_PRESETS.find((p) => p.id === id);
  if (!found) throw new Error(`unknown preset: ${id}`);
  return found;
}
