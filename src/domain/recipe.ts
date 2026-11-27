import { DEFAULT_ADJUSTMENTS, DEFAULT_LENS, DEFAULT_MACRO, deltaFor, type Adjustments, type AdjustmentKey, type EditSettings } from './film-params';
import { findPreset, type PresetId } from './preset';

// 레시피(recipes REQ-001): 베이스 필터 + [편집]에 보이는 최종값 7개.
// 출처: 사용자가 전달한 코덱스의 1차 레시피 20개(2026-11-18). 셰이더로 렌더해 본 뒤 Claude가 조정했다.
//  - 그레인: 원래 5~20이라 입자가 거의 안 보여 앱의 필터 그레인 범위(고운 30·중간 57·굵은 83)에 맞춰 20~80으로 키웠다.
//  - 거의 같아 보이던 조합(1~7번, 4·6번, 10·11번)은 값을 벌려 구별되게 했다.
//  - 효과를 기본 끔으로 바꾼 뒤(effects-off) 그레인 없이 거의 같던 바다 유리·창가 자리 값을 다시 벌렸다.

export type Recipe = {
  readonly id: string;
  readonly name: string;
  /** 한 줄 설명(스크린리더 힌트) */
  readonly note: string;
  readonly presetId: PresetId;
  /** [편집]에 보이는 최종값(강도 100 기준) */
  readonly values: Adjustments;
};

const r = (
  id: string,
  name: string,
  note: string,
  presetId: PresetId,
  [brightness, contrast, saturation, warmth, fade, vignette, grain]: readonly [number, number, number, number, number, number, number],
): Recipe => ({ id, name, note, presetId, values: { brightness, contrast, saturation, warmth, fade, vignette, grain } });

/** 필름마다 3개(recipes-per-film REQ-001). 값 순서: 밝기 / 대비 / 채도 / 색온도 / 바랜 / 비네팅 / 그레인 */
export const RECIPES: readonly Recipe[] = [
  // 몽롱
  r('mongrong-afternoon', '몽롱한 오후', '빛이 살짝 번진 듯한 빈티지 톤', 'mongrong', [14, -18, -16, 16, 34, 12, 60]),
  r('mongrong-dream', '꿈결', '밝고 뿌옇게 번진 꿈 같은 장면', 'mongrong', [22, -26, -8, 6, 46, 4, 50]),
  r('mongrong-night', '몽롱한 밤', '어둡고 따뜻하게 가라앉은 밤', 'mongrong', [-14, 6, -24, 22, 26, 24, 75]),
  // 새벽
  r('rainy-window', '비 오는 창가', '차갑고 조용한 빗날 풍경', 'dawn', [-6, -18, -28, -10, 32, 10, 50]),
  r('blue-dawn', '푸른 새벽', '해 뜨기 전 푸른 거리', 'dawn', [-6, 12, -4, -36, 4, 14, 45]),
  r('first-train', '새벽 첫차', '밝아 오는 하늘과 맑은 공기', 'dawn', [8, -4, 8, -22, 16, 4, 35]),
  // 아침
  r('white-curtain', '하얀 커튼', '밝은 실내와 커튼을 가볍게', 'morning', [30, -22, -18, -6, 18, 2, 20]),
  r('peach-morning', '복숭아빛 아침', '부드럽게 따뜻한 인물·일상 사진', 'morning', [16, -12, 2, 26, 16, 4, 25]),
  r('commute', '이른 출근길', '차분하고 서늘한 아침 거리', 'morning', [4, 6, -14, -18, 10, 12, 35]),
  // 오후
  r('sunlight-piece', '햇빛 한 조각', '나무 테이블이나 카페의 따뜻한 빛', 'afternoon', [10, 8, 6, 30, 8, 14, 35]),
  r('after-nap', '낮잠 끝', '나른하고 밝게 바랜 오후', 'afternoon', [20, -18, -10, 14, 30, 4, 28]),
  r('window-shadow', '창가 그림자', '진한 그림자와 또렷한 햇빛', 'afternoon', [-8, 24, -4, 22, 4, 24, 45]),
  // 석양
  r('sunset-letter', '노을 편지', '주황빛 노을을 선명하게', 'sunset', [2, 12, 14, 40, 10, 16, 55]),
  r('pink-evening', '분홍 저녁', '부드럽고 연한 저녁 하늘', 'sunset', [12, -14, 4, 14, 26, 6, 35]),
  r('last-light', '마지막 빛', '해가 지기 직전의 깊고 진한 색', 'sunset', [-14, 24, 24, 55, 2, 28, 65]),
  // 흑백
  r('quiet-mono', '조용한 흑백', '부드러운 흑백 인물과 거리', 'mono', [8, -12, -100, 0, 22, 10, 70]),
  r('sharp-mono', '선명한 흑백', '대비가 강한 거리와 건물', 'mono', [-4, 32, -100, 0, 2, 20, 85]),
  r('faded-mono', '바랜 흑백', '오래된 앨범 속 회색빛 사진', 'mono', [16, -28, -100, 0, 50, 6, 90]),
  // 바랜
  r('old-postcard', '오래된 엽서', '색이 바랜 여행 사진과 오래된 건물', 'faded', [6, -22, -34, 16, 55, 14, 75]),
  r('grandma-album', '할머니 앨범', '누렇게 바랜 오래된 사진', 'faded', [10, -28, -50, 34, 70, 20, 90]),
  r('faded-sea', '빛바랜 바다', '차갑게 바랜 여름 여행', 'faded', [14, -16, -22, -18, 45, 6, 65]),
  // 카페
  r('cafe-warmth', '카페의 온도', '커피, 나무 가구와 따뜻한 실내', 'cafe', [8, -6, -10, 24, 22, 14, 55]),
  r('window-seat', '창가 자리', '밝은 창가와 부드러운 그림자', 'cafe', [12, -8, 6, 20, 24, 10, 40]),
  r('late-cafe', '늦은 밤 카페', '조명 아래 어둡고 따뜻한 실내', 'cafe', [-14, 16, -18, 34, 10, 26, 70]),
  // 음식
  r('dessert-time', '디저트 타임', '빵과 디저트를 밝고 먹음직스럽게', 'food', [16, 6, 14, 12, 4, 4, 22]),
  r('breakfast-table', '아침 식탁', '밝고 깨끗한 아침 상차림', 'food', [24, -10, 0, -6, 12, 2, 20]),
  r('dinner-table', '저녁 한상', '진하고 따뜻한 저녁 음식', 'food', [0, 16, 24, 28, 2, 16, 30]),
  // 일본
  r('glass-afternoon', '유리잔의 오후', '창가의 물잔과 햇빛. 맑고 부드러운 시작점', 'japan', [22, -24, -14, 0, 30, 4, 25]),
  r('slow-alley', '느린 골목', '오래된 골목에 어울리는 흐린 필름감', 'japan', [4, -16, -28, 6, 40, 12, 50]),
  r('photo-studio', '사진관 창문', '서늘하고 또렷한 거리 풍경', 'japan', [6, 10, 8, -14, 10, 10, 30]),
  // 봄
  r('sunday-walk', '일요일 산책', '햇살과 초록이 자연스러운 데일리 톤', 'spring', [14, -6, 6, 10, 10, 6, 28]),
  r('green-shade', '초록 그늘', '숲과 나뭇잎을 차분하게', 'spring', [2, -10, -20, -10, 20, 10, 30]),
  r('cherry-blossom', '벚꽃 아래', '밝고 화사한 꽃길', 'spring', [26, -16, 12, 16, 22, 2, 22]),
  // 여름
  r('summer-blue', '여름의 파란색', '하늘과 바다가 시원한 청량한 톤', 'summer', [12, 10, 22, -18, 6, 6, 22]),
  r('pool-afternoon', '수영장 오후', '눈부시게 밝은 물빛', 'summer', [24, 2, 32, -30, 2, 2, 20]),
  r('summer-night', '여름밤', '따뜻하고 진한 한여름 밤', 'summer', [-12, 18, 10, 18, 6, 24, 45]),
  // 가을
  r('autumn-bookmark', '가을 책갈피', '낙엽, 책, 갈색 계열의 풍경', 'autumn', [2, 4, -16, 26, 24, 14, 55]),
  r('maple-road', '단풍길', '붉은 단풍을 선명하게', 'autumn', [8, 12, 22, 32, 6, 8, 40]),
  r('falling-leaves', '낙엽 비', '흐리고 쓸쓸한 늦가을', 'autumn', [-10, -12, -30, 12, 36, 18, 65]),
  // 겨울
  r('winter-air', '겨울 공기', '흰 눈과 차가운 날의 맑은 톤', 'winter', [18, -6, -26, -26, 10, 6, 28]),
  r('white-morning', '하얀 아침', '눈 덮인 밝고 부드러운 아침', 'winter', [30, -18, -12, -10, 20, 2, 22]),
  r('winter-evening', '겨울 저녁', '어둡고 시린 겨울 저녁', 'winter', [-14, 14, -32, -40, 6, 22, 45]),
  // 밤
  r('night-walk', '밤의 산책', '어두운 거리와 간판 불빛', 'night', [-14, 20, -12, -12, 8, 24, 80]),
  r('neon-street', '네온 거리', '간판 불빛을 진하게', 'night', [-4, 28, 26, -22, 2, 18, 70]),
  r('street-lamp', '가로등 아래', '따뜻한 가로등과 흐린 밤', 'night', [-20, 8, -26, 26, 18, 30, 90]),
  // 바다
  r('sea-glass', '바다 유리', '바닷물과 유리의 투명한 느낌', 'sea', [16, -12, 18, -14, 10, 2, 25]),
  r('wave-sound', '파도 소리', '선명한 파란 바다', 'sea', [6, 16, 24, -28, 2, 10, 30]),
  r('cloudy-sea', '흐린 바다', '회색빛 차분한 바다', 'sea', [-6, -14, -28, -20, 30, 12, 50]),
  // 토이 컬러
  r('toy-plastic', '플라스틱 렌즈', '탁하고 진한 장난감 카메라의 기본 느낌', 'toyColor', [6, 60, -24, 18, 20, 100, 83]),
  r('toy-flea', '벼룩시장', '따뜻하게 바랜 주말 풍경', 'toyColor', [14, 30, -34, 34, 40, 80, 70]),
  r('toy-tunnel', '터널 끝', '가장자리가 깊게 어두운 거리', 'toyColor', [-12, 84, -10, 6, 8, 100, 90]),
  // 토이 흑백
  r('toy-newsprint', '신문 사진', '거칠고 진한 흑백 거리', 'toyMono', [-6, 90, -100, 0, 10, 100, 90]),
  r('toy-fog', '안개 낀 아침', '부드럽게 뜬 회색 흑백', 'toyMono', [16, 40, -100, 0, 45, 70, 75]),
  r('toy-shadow', '그림자놀이', '어둡고 깊은 흑백 그림자', 'toyMono', [-20, 70, -100, 0, 4, 100, 83]),
  // 토이 크로스
  r('toy-lime', '라임 소다', '청록과 노랑이 진한 크로스 현상', 'toyCross', [10, 80, 60, -16, 6, 90, 60]),
  r('toy-arcade', '오락실', '어둡고 색이 튀는 밤의 불빛', 'toyCross', [-12, 90, 80, -30, 2, 100, 80]),
  r('toy-poolside', '낡은 수영장', '밝고 바랜 청록빛 물가', 'toyCross', [18, 50, 20, -24, 30, 70, 50]),
];

/** 그 필름의 레시피(화면은 고른 필름의 레시피만 보여 준다. recipes-per-film REQ-002) */
export function recipesFor(presetId: PresetId): readonly Recipe[] {
  return RECIPES.filter((recipe) => recipe.presetId === presetId);
}

const KEYS = Object.keys(DEFAULT_ADJUSTMENTS) as AdjustmentKey[];

/** 레시피를 적용한 설정: 베이스 필터, 강도 100, 효과 3개 모두 끔(effects-off), [편집]에 레시피 값이 보이도록 델타 계산.
 *  레시피의 그레인 값은 사용자가 [이펙트]에서 그레인을 켜면 보인다.
 *  프레임·와이드 위치·접사·렌즈 필터는 레시피가 아니라 지금 고른 값(keep)을 유지한다(edit-info-frames REQ-003, toy-macro-lens-wide) */
export type KeptSettings = Partial<Pick<EditSettings, 'frame' | 'wideOffset' | 'wideBackground' | 'macro' | 'lens'>>;
export function applyRecipe(recipe: Recipe, keep: KeptSettings = {}): EditSettings {
  const params = findPreset(recipe.presetId).params;
  const adjust = { ...DEFAULT_ADJUSTMENTS };
  for (const key of KEYS) adjust[key] = deltaFor(params, 100, key, recipe.values[key]);
  return { presetId: recipe.presetId, intensity: 100, effects: { grain: false, lightLeak: false, dateStamp: false },
    adjust,
    frame: keep.frame ?? 'none',
    wideOffset: keep.wideOffset ?? 0,
    wideBackground: keep.wideBackground ?? 'white',
    macro: keep.macro ?? DEFAULT_MACRO,
    lens: keep.lens ?? DEFAULT_LENS,
  };
}

/** 지금 설정이 그 레시피를 적용한 그대로인지(선택 표시용). 프레임·와이드 위치·접사·렌즈 필터는 보지 않는다 */
export function matchesRecipe(settings: EditSettings, recipe: Recipe): boolean {
  const applied = applyRecipe(recipe);
  return (
    settings.presetId === applied.presetId &&
    settings.intensity === applied.intensity &&
    settings.effects.grain === applied.effects.grain &&
    settings.effects.lightLeak === applied.effects.lightLeak &&
    settings.effects.dateStamp === applied.effects.dateStamp &&
    KEYS.every((key) => settings.adjust[key] === applied.adjust[key])
  );
}
