import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_EFFECTS,
  ORIGINAL_SETTINGS,
  clampAdjustments,
  deltaFor,
  finalParams,
  toolValues,
  DEFAULT_SETTINGS,
  FILM_PRESETS,
  IDENTITY_PARAMS,
  effectiveParams,
  exportSize,
  findPreset,
  formatDateStamp,
  previewSize,
  grainSeed,
  parseExifDate,
  stampDate,
} from '../../src/domain';

/** 숫자·배열 값을 0.01 이내로 비교한다(편집 도구 정수 눈금 차이) */
function close(a: Record<string, unknown>, b: Record<string, unknown>) {
  for (const k of Object.keys(b)) {
    const [x, y] = [a[k], b[k]];
    if (Array.isArray(y)) (x as number[]).forEach((v, i) => expect(Math.abs(v - (y as number[])[i])).toBeLessThanOrEqual(0.01));
    else expect(Math.abs((x as number) - (y as number))).toBeLessThanOrEqual(0.01);
  }
}

describe('프리셋(REQ-002)', () => {
  test('19개가 시간 → 계절 → 장면 → 고전 → 토이 순서이고 첫 번째가 기본 선택이다(more-presets AC-001)', () => {
    expect(FILM_PRESETS.map((p) => p.name)).toEqual([
      '몽롱', 'Blue Hour', 'Milk Light', 'Honey Noon', 'Low Sun', 'Neon Night',
      'Petal', 'Salt Air', 'Amber', 'Frost',
      'Latte', 'Table', 'Soft Tokyo', 'Seaside',
      'Silver', 'Old Print',
      'Toy Pop', 'Toy Grey', 'Toy Cross',
    ]);
    expect(new Set(FILM_PRESETS.map((p) => p.id)).size).toBe(19);
    expect(DEFAULT_SETTINGS.presetId).toBe(FILM_PRESETS[0].id);
  });
  test('프리셋마다 원본과 다른 보정 값을 가진다', () => {
    for (const p of FILM_PRESETS) expect(p.params).not.toEqual(IDENTITY_PARAMS);
  });
});

describe('강도(REQ-003, AC-007)', () => {
  const p = findPreset('summer').params;
  // preset-grain: 그레인(세기·입자 크기)은 강도와 상관없이 필터 값을 유지한다. 색 보정만 원본으로 돌아간다
  const noGrain = (x: typeof p) => ({ ...x, grain: 0, grainCells: 900 });
  test('0이면 색 보정은 항등 값, 100이면 프리셋 값. 그레인은 그대로', () => {
    expect(noGrain(effectiveParams(p, 0))).toEqual(IDENTITY_PARAMS);
    expect(effectiveParams(p, 0)).toMatchObject({ grain: p.grain, grainCells: p.grainCells });
    expect(effectiveParams(p, 100)).toEqual(p);
  });
  test('50은 0과 100의 중간이다', () => {
    const half = effectiveParams(p, 50);
    expect(half.contrast).toBeCloseTo(p.contrast / 2);
    expect(half.saturation).toBeCloseTo(p.saturation / 2);
    expect(half.shadowStrength).toBeCloseTo(p.shadowStrength / 2);
  });
  test('범위 밖·숫자가 아닌 값은 0..100으로 자른다', () => {
    expect(effectiveParams(p, 150)).toEqual(p);
    expect(noGrain(effectiveParams(p, -5))).toEqual(IDENTITY_PARAMS);
    expect(noGrain(effectiveParams(p, Number.NaN))).toEqual(IDENTITY_PARAMS);
  });
});

describe('효과 기본값(effects-off: 처음의 그레인 기본 켬을 대체)', () => {
  test('효과 3개 모두 끔, 강도 70(effects-off AC-001, default-intensity AC-001)', () => {
    expect(DEFAULT_EFFECTS).toEqual({ grain: false, lightLeak: false, dateStamp: false });
    expect(DEFAULT_SETTINGS.intensity).toBe(70);
  });
});

describe('그레인 시드(AC-009)', () => {
  test('같은 사진은 같은 시드, 다른 사진은 다른 시드', () => {
    expect(grainSeed('photo-a')).toBe(grainSeed('photo-a'));
    expect(grainSeed('photo-a')).not.toBe(grainSeed('photo-b'));
    expect(grainSeed('photo-a')).toBeGreaterThanOrEqual(0);
    expect(grainSeed('photo-a')).toBeLessThan(1);
  });
});

describe('날짜 각인(AC-010, AC-011)', () => {
  const today = { year: 2026, month: 11, day: 18 };
  test("EXIF 2024:03:05 → '24 03 05", () => {
    expect(formatDateStamp(stampDate('2024:03:05 10:00:00', today))).toBe("'24 03 05");
  });
  test('EXIF가 없거나 잘못되면 오늘 날짜', () => {
    expect(formatDateStamp(stampDate(undefined, today))).toBe("'26 11 18");
    expect(stampDate('2024-03-05', today)).toEqual(today);
    expect(parseExifDate('2024:13:01 00:00:00')).toBeNull();
  });
  test('2000년대 초 연도도 두 자리로 채운다', () => {
    expect(formatDateStamp({ year: 2005, month: 1, day: 2 })).toBe("'05 01 02");
  });
});

describe('저장 크기(AC-013)', () => {
  test('긴 변 6000 → 4096, 비율 유지', () => {
    expect(exportSize({ width: 6000, height: 4000 })).toEqual({ width: 4096, height: 2731 });
    expect(exportSize({ width: 3000, height: 6000 })).toEqual({ width: 2048, height: 4096 });
  });
  test('4096 이하는 그대로', () => {
    expect(exportSize({ width: 4096, height: 3072 })).toEqual({ width: 4096, height: 3072 });
    expect(exportSize({ width: 800, height: 600 })).toEqual({ width: 800, height: 600 });
  });
  test('잘못된 크기는 오류', () => {
    expect(() => exportSize({ width: 0, height: 10 })).toThrow('invalid image size');
  });
});

describe('미리보기 크기(more-presets AC-005)', () => {
  test('긴 변 1600으로 줄이고 비율을 지킨다. 1600 이하는 그대로', () => {
    expect(previewSize({ width: 6000, height: 4000 })).toEqual({ width: 1600, height: 1067 });
    expect(previewSize({ width: 3000, height: 4000 })).toEqual({ width: 1200, height: 1600 });
    expect(previewSize({ width: 1600, height: 900 })).toEqual({ width: 1600, height: 900 });
  });
});

describe('편집 값(editor-tabs REQ-002)', () => {
  const p = findPreset('mongrong').params;
  // 2026-11-18 preset-edit-values: adjust는 "필터 값에서 직접 바꾼 양"이 되었다. 정수 눈금 때문에 0.01 이내 차이가 난다
  test('편집 값이 0이면 강도만 반영한 값과 0.01 이내로 같다(AC-003)', () => {
    for (const intensity of [0, 50, 100]) close(finalParams(p, intensity, DEFAULT_ADJUSTMENTS), effectiveParams(p, intensity));
  });
  test('밝기 +50은 노출을 0.3스톱 올리고 다른 값은 그대로다(AC-004)', () => {
    const out = finalParams(p, 100, { ...DEFAULT_ADJUSTMENTS, brightness: 50 });
    expect(out.exposure).toBeCloseTo(p.exposure + 0.3);
    close({ ...out, exposure: 0 }, { ...p, exposure: 0 });
  });
  test('범위 밖 값은 자른다(AC-006)', () => {
    expect(clampAdjustments({ ...DEFAULT_ADJUSTMENTS, brightness: 150, fade: -10, warmth: Number.NaN })).toEqual({ ...DEFAULT_ADJUSTMENTS, brightness: 100, fade: 0, warmth: 0 });
  });
  test('강도 0이어도 편집 값은 반영된다(AC-007)', () => {
    expect(finalParams(p, 0, { ...DEFAULT_ADJUSTMENTS, contrast: 40 }).contrast).toBeCloseTo(0.2);
  });
  test('원본 비교 설정은 강도 0, 효과 끔, 편집 0이다', () => {
    expect(ORIGINAL_SETTINGS).toMatchObject({ intensity: 0, effects: { grain: false, lightLeak: false, dateStamp: false }, adjust: DEFAULT_ADJUSTMENTS });
    // 그레인 세기는 남지만 원본 비교 설정은 그레인 효과를 끄므로 셰이더 세기는 0이다(film-shader 테스트에서 확인)
    const out = finalParams(findPreset(ORIGINAL_SETTINGS.presetId).params, 0, ORIGINAL_SETTINGS.adjust);
    close({ ...out, grain: 0, grainCells: 900 }, IDENTITY_PARAMS);
  });
});

describe('편집 도구에 필터 값(preset-edit-values)', () => {
  const spring = findPreset('spring').params;
  const zero = DEFAULT_ADJUSTMENTS;
  test('봄 강도 100: 밝기 +20, 대비 −24, 채도 +5, 색온도 +4, 바랜 33, 비네팅 17(AC-001)', () => {
    expect(toolValues(spring, 100, zero)).toEqual({ brightness: 20, contrast: -24, saturation: 5, warmth: 4, fade: 33, vignette: 17, grain: 30 });
  });
  test('봄 강도 50은 절반(AC-002)', () => {
    expect(toolValues(spring, 50, zero)).toMatchObject({ brightness: 10, contrast: -12, fade: 17 });
  });
  test('흑백 채도 −100, 석양 색온도는 범위 안의 양수(AC-003)', () => {
    expect(toolValues(findPreset('mono').params, 100, zero).saturation).toBe(-100);
    const warm = toolValues(findPreset('sunset').params, 100, zero).warmth;
    expect(warm).toBeGreaterThan(0);
    expect(warm).toBeLessThanOrEqual(100);
  });
  test('16개 모두 직접 바꾸지 않으면 최종 값이 필터만의 값과 0.01 이내(AC-004)', () => {
    for (const f of FILM_PRESETS) for (const i of [100, 60]) close(finalParams(f.params, i, zero), effectiveParams(f.params, i));
  });
  test('밝기를 +35로 바꾸면 그 값이 쓰이고, 강도 50에서는 10 + 15 = +25(AC-005, AC-006)', () => {
    const d = deltaFor(spring, 100, 'brightness', 35);
    expect(d).toBe(15);
    const adjust = { ...zero, brightness: d };
    expect(toolValues(spring, 100, adjust).brightness).toBe(35);
    expect(finalParams(spring, 100, adjust).exposure).toBeCloseTo(0.35 * 0.6);
    expect(toolValues(spring, 50, adjust).brightness).toBe(25);
  });
  test('보이는 값은 도구 범위를 넘지 않는다', () => {
    expect(toolValues(spring, 100, { ...zero, brightness: 200 }).brightness).toBe(100);
    expect(deltaFor(spring, 100, 'fade', -50)).toBe(-33);
  });
});

describe('필터별 그레인(preset-grain)', () => {
  const g = (id: Parameters<typeof findPreset>[0]) => findPreset(id).params;
  test('굵은 묶음 > 중간 > 고운 묶음: 세기는 크고 입자 칸은 적다(AC-001)', () => {
    const coarse = ['mono', 'night', 'faded', 'toyColor', 'toyMono'] as const;
    const medium = ['mongrong', 'dawn', 'autumn', 'cafe', 'sunset', 'toyCross'] as const;
    const fine = ['morning', 'spring', 'japan', 'food', 'summer', 'sea', 'winter', 'afternoon'] as const;
    expect(coarse.length + medium.length + fine.length).toBe(FILM_PRESETS.length);
    const minOf = (ids: readonly string[], k: 'grain' | 'grainCells') => Math.min(...ids.map((id) => g(id as never)[k]));
    const maxOf = (ids: readonly string[], k: 'grain' | 'grainCells') => Math.max(...ids.map((id) => g(id as never)[k]));
    expect(minOf(coarse, 'grain')).toBeGreaterThan(maxOf(medium, 'grain'));
    expect(minOf(medium, 'grain')).toBeGreaterThan(maxOf(fine, 'grain'));
    expect(maxOf(coarse, 'grainCells')).toBeLessThan(minOf(medium, 'grainCells'));
    expect(maxOf(medium, 'grainCells')).toBeLessThan(minOf(fine, 'grainCells'));
  });
  test('강도를 바꿔도 그레인 도구 값과 최종 그레인 세기가 그대로다(AC-005)', () => {
    const spring = g('spring');
    expect(toolValues(spring, 30, DEFAULT_ADJUSTMENTS).grain).toBe(toolValues(spring, 100, DEFAULT_ADJUSTMENTS).grain);
    expect(finalParams(spring, 30, DEFAULT_ADJUSTMENTS).grain).toBeCloseTo(finalParams(spring, 100, DEFAULT_ADJUSTMENTS).grain);
  });
  test('그레인 도구: 봄 30에서 55로 바꾸면 델타 25, 강도와 상관없이 유지(AC-004)', () => {
    const spring = g('spring');
    const d = deltaFor(spring, 40, 'grain', 55);
    expect(d).toBe(25);
    expect(toolValues(spring, 100, { ...DEFAULT_ADJUSTMENTS, grain: d }).grain).toBe(55);
    expect(finalParams(spring, 100, { ...DEFAULT_ADJUSTMENTS, grain: d }).grain).toBeCloseTo(0.55 * 1.5);
  });
});
