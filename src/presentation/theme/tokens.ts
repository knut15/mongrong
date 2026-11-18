// 디자인 토큰 원본(docs/design-contract.md). 화면·컴포넌트는 literal 대신 이 값을 쓴다.
// 방향: 어두운 필름 카메라 바디 위에 사진이 놓인 느낌. 강조색은 날짜 각인의 주황.

export const color = {
  bg: '#0E0D0B',
  surface: '#1B1916',
  surfaceRaised: '#26231F',
  border: '#3A352E',
  text: '#F3EEE6',
  textMuted: '#A79F92',
  accent: '#F08A24',
  onAccent: '#1A1206',
  danger: '#FF6B5E',
  scrim: 'rgba(14, 13, 11, 0.72)',
  /** 사진 위 가는 구분선(원본 비교). 사진이 비쳐 보이게 반투명한 text 색 */
  divider: 'rgba(243, 238, 230, 0.55)',
  transparent: 'transparent',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 6, md: 12, lg: 20, pill: 999 } as const;

export const font = {
  size: { caption: 12, body: 15, label: 16, title: 22, display: 34 },
  weight: { regular: '400', medium: '600', bold: '700' },
  lineHeight: { caption: 16, body: 21, title: 28, display: 40 },
  letterSpacing: { display: 6, label: 0.5 },
} as const;

export const line = { hairline: 1, focus: 2 } as const;

/** 터치 영역 최소 크기(design.config.cjs minTouchTarget와 같다) */
export const touch = { min: 44, icon: 20 } as const;
