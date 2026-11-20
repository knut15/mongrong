import { clampMacro, cplAmount, finalParams, findPreset, ndStops, type EditSettings } from '../../domain';
import { FILM_UNIFORMS } from './film-shader';

// 편집 설정 → 셰이더 uniform 값(선언 순서대로 펼친 배열).

export type Rect = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };

export const LEAK_AMOUNT = 0.55;

export function filmUniforms(settings: EditSettings, grainSeed: number, rect: Rect): Record<string, number | number[]> {
  const macro = clampMacro(settings.macro);
  const p = finalParams(findPreset(settings.presetId).params, settings.intensity, settings.adjust);
  return {
    origin: [rect.x, rect.y],
    size: [rect.width, rect.height],
    exposure: p.exposure,
    contrast: p.contrast,
    saturation: p.saturation,
    temperature: p.temperature,
    tint: p.tint,
    fade: p.fade,
    shadowTint: [...p.shadowTint],
    shadowStrength: p.shadowStrength,
    highlightTint: [...p.highlightTint],
    highlightStrength: p.highlightStrength,
    vignette: p.vignette,
    // 그레인 효과를 끄면 필터·편집 그레인과 상관없이 입자가 없다(preset-grain REQ-001)
    grainAmount: settings.effects.grain ? p.grain : 0,
    grainSeed,
    grainCells: p.grainCells,
    // 빛샘 효과와 필름 자체의 빛샘(토이 컬러)을 더한다
    leakAmount: Math.min(1, (settings.effects.lightLeak ? LEAK_AMOUNT : 0) + p.leak),
    ndStops: ndStops(settings.lens),
    cpl: cplAmount(settings.lens),
    uvFilter: settings.lens.uv ? 1 : 0,
    edgeBlur: p.edgeBlur,
    focus: [macro.x, macro.y],
    focusBlur: macro.on ? 1 : 0,
  };
}

export function flattenUniforms(values: Record<string, number | number[]>): number[] {
  return FILM_UNIFORMS.flatMap(([name, n]) => {
    const v = values[name];
    const list = typeof v === 'number' ? [v] : v;
    if (!list || list.length !== n) throw new Error(`uniform ${name} needs ${n} values`);
    return list;
  });
}
