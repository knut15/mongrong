// 색 테마(themes REQ-001). 모든 테마는 같은 키를 갖고, 화면은 키로만 색을 쓴다.
// 시안: 아티팩트 "MONGRONG 컬러 시안"(2026-11-18). 밝은 테마는 대비를 맞추려고 강조색을 쓰임새별로 나눴다.
//  - accent: 선택 테두리·밑줄·게이지 표시 같은 선(바탕 대비 3:1 이상)
//  - accentText: 강조 글자(선택된 이름 등, 4.5:1 이상)
//  - accentFill + onAccent: 저장 버튼처럼 강조색으로 채운 면과 그 위 글자(4.5:1 이상)

export type Palette = {
  readonly bg: string;
  readonly surface: string;
  readonly surfaceRaised: string;
  readonly border: string;
  readonly text: string;
  readonly textMuted: string;
  readonly accent: string;
  readonly accentText: string;
  readonly accentFill: string;
  readonly onAccent: string;
  readonly danger: string;
  /** 선택된 탭 칸 바탕: 강조색을 아주 옅게(8%) */
  readonly selectedTint: string;
  /** 사진 위 글자 받침("원본" 표시). 사진 위라 테마와 상관없이 어둡다 */
  readonly scrim: string;
  /** scrim 위 글자. 밝은 테마에서도 밝다(text를 쓰면 밝은 테마에서 어두운 받침 위 어두운 글자가 된다) */
  readonly onScrim: string;
  /** 사진 위 가는 구분선 */
  readonly divider: string;
  readonly transparent: string;
};

export type ThemeId = 'mongrong' | 'whiteBlue' | 'navyCoral' | 'darkroom' | 'sage' | 'filmYellow';

export type Theme = {
  readonly id: ThemeId;
  readonly name: string;
  /** 바탕이 어두운지(상태 막대 글자색) */
  readonly dark: boolean;
  readonly palette: Palette;
};

/** 강조색을 아주 옅게 깐 바탕 */
const soft = (hex: string) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, 0.08)`;

const photoOverlay = { scrim: 'rgba(14, 13, 11, 0.72)', onScrim: '#F3EEE6', divider: 'rgba(243, 238, 230, 0.55)', transparent: 'transparent' } as const;

/** 기본 테마: 어두운 필름 카메라 바디에 라벤더(밝은 보라) 강조색. 고정 기본값.
 *  강조색은 처음에 날짜 각인의 주황(#F08A24)이었고 2026-11-20 사용자 요청으로 라벤더로 바꿨다. 사진에 찍히는 날짜 각인은 주황 그대로다 */
const LAVENDER = '#B9A5F7';
export const MONGRONG_PALETTE: Palette = {
  bg: '#0E0D0B',
  surface: '#1B1916',
  surfaceRaised: '#26231F',
  border: '#3A352E',
  text: '#F3EEE6',
  textMuted: '#A79F92',
  accent: LAVENDER,
  selectedTint: soft(LAVENDER),
  accentText: LAVENDER,
  accentFill: LAVENDER,
  onAccent: '#1B1530',
  danger: '#FF6B5E',
  ...photoOverlay,
};

export const THEMES: readonly Theme[] = [
  { id: 'mongrong', name: '몽롱', dark: true, palette: MONGRONG_PALETTE },
  {
    id: 'whiteBlue',
    name: '화이트 블루',
    dark: false,
    palette: {
      bg: '#FFFFFF',
      surface: '#F1F5FA',
      surfaceRaised: '#E4ECF6',
      border: '#D3DDEA',
      text: '#0E1A2B',
      textMuted: '#586579',
      accent: '#2681F2',
      selectedTint: soft('#2681F2'),
      accentText: '#1A6AD6',
      accentFill: '#1A73E8',
      onAccent: '#FFFFFF',
      danger: '#D93025',
      ...photoOverlay,
    },
  },
  {
    id: 'navyCoral',
    name: '네이비 코랄',
    dark: true,
    palette: {
      bg: '#0E1A33',
      surface: '#172647',
      surfaceRaised: '#213361',
      border: '#2D4070',
      text: '#F5F1EB',
      textMuted: '#A7B2C7',
      accent: '#FF7A66',
      selectedTint: soft('#FF7A66'),
      accentText: '#FF7A66',
      accentFill: '#FF7A66',
      onAccent: '#2A0F0A',
      danger: '#FF8A80',
      ...photoOverlay,
    },
  },
  {
    id: 'darkroom',
    name: '암실 레드',
    dark: true,
    palette: {
      bg: '#111110',
      surface: '#1C1B1A',
      surfaceRaised: '#282624',
      border: '#3A3734',
      text: '#EEEAE4',
      textMuted: '#9D968E',
      accent: '#E5484D',
      selectedTint: soft('#E5484D'),
      accentText: '#F06A6E',
      accentFill: '#C62F35',
      onAccent: '#FFFFFF',
      danger: '#FF8A65',
      ...photoOverlay,
    },
  },
  {
    id: 'sage',
    name: '세이지 그린',
    dark: false,
    palette: {
      bg: '#F6F7F3',
      surface: '#ECEFE7',
      surfaceRaised: '#DFE5D8',
      border: '#CDD5C5',
      text: '#1D2A22',
      textMuted: '#5A6A5F',
      accent: '#3E8E68',
      selectedTint: soft('#3E8E68'),
      accentText: '#2B7351',
      accentFill: '#2F7A57',
      onAccent: '#FFFFFF',
      danger: '#C0392B',
      ...photoOverlay,
    },
  },
  {
    id: 'filmYellow',
    name: '필름 옐로',
    dark: true,
    palette: {
      bg: '#171714',
      surface: '#22211D',
      surfaceRaised: '#2E2C27',
      border: '#403D36',
      text: '#F4F1E6',
      textMuted: '#A9A493',
      accent: '#F2C230',
      selectedTint: soft('#F2C230'),
      accentText: '#F2C230',
      accentFill: '#F2C230',
      onAccent: '#1C1600',
      danger: '#FF7B6B',
      ...photoOverlay,
    },
  },
];

export const DEFAULT_THEME_ID: ThemeId = 'mongrong';

/** 저장된 값으로 테마 찾기. 없거나 모르는 값이면 기본(몽롱) */
export function themeById(id: string | null | undefined): Theme {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}
