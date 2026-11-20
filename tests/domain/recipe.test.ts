import { ADJUSTMENT_RANGES, DEFAULT_SETTINGS, FILM_PRESETS, RECIPES, applyRecipe, findPreset, matchesRecipe, recipesFor, toolValues } from '../../src/domain';

// 레시피(recipes REQ-001)
describe('레시피 데이터', () => {
  test('필름 19개마다 3개, 총 57개, 이름·설명이 있고 모든 값이 도구 범위 안, 그레인 20 이상(recipes AC-001, recipes-per-film AC-001)', () => {
    expect(RECIPES).toHaveLength(57);
    for (const p of FILM_PRESETS) expect({ film: p.id, count: recipesFor(p.id).length }).toEqual({ film: p.id, count: 3 });
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(57);
    expect(new Set(RECIPES.map((r) => r.name)).size).toBe(57);
    for (const r of RECIPES) {
      expect(r.note.length).toBeGreaterThan(5);
      expect(() => findPreset(r.presetId)).not.toThrow();
      for (const [key, range] of Object.entries(ADJUSTMENT_RANGES)) {
        const v = r.values[key as keyof typeof r.values];
        expect({ id: r.id, key, inRange: v >= range.min && v <= range.max }).toEqual({ id: r.id, key, inRange: true });
      }
      expect(r.values.grain).toBeGreaterThanOrEqual(20);
    }
  });

  test('적용하면 베이스 필터·강도 100·효과 3개 끔, [편집]에 레시피 값 그대로(AC-002, effects-off AC-002)', () => {
    for (const r of RECIPES) {
      const s = applyRecipe(r);
      expect(s).toMatchObject({ presetId: r.presetId, intensity: 100, effects: { grain: false, lightLeak: false, dateStamp: false } });
      expect({ id: r.id, shown: toolValues(findPreset(r.presetId).params, 100, s.adjust) }).toEqual({ id: r.id, shown: r.values });
    }
  });

  test('적용한 설정은 그 레시피와 맞고, 값 하나만 바뀌어도 맞지 않는다', () => {
    const r = RECIPES[7];
    const s = applyRecipe(r);
    expect(matchesRecipe(s, r)).toBe(true);
    expect(matchesRecipe({ ...s, adjust: { ...s.adjust, brightness: s.adjust.brightness + 1 } }, r)).toBe(false);
    expect(matchesRecipe({ ...s, intensity: 99 }, r)).toBe(false);
    expect(matchesRecipe(DEFAULT_SETTINGS, r)).toBe(false);
  });
});
