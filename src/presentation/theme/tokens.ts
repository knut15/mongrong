// 디자인 토큰 원본(docs/design-contract.md). 화면·컴포넌트는 literal 대신 이 값을 쓴다.
// 방향: 어두운 필름 카메라 바디 위에 사진이 놓인 느낌. 강조색은 라벤더(밝은 보라, 2026-11-20 주황에서 변경).
// 색은 테마마다 다르다: palettes.ts

import { MONGRONG_PALETTE } from './palettes';

/** 기본 테마(몽롱)의 색. 화면·컴포넌트는 테마를 따르도록 useThemedStyles·usePalette를 쓴다(themes) */
export const color = MONGRONG_PALETTE;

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

/** 프레임 결과의 흰·검은 배경과 그 위 글자 색. 테마와 상관없이 사진 결과 색이라 팔레트와 따로 둔다(frame-strip) */
export const frameSwatch = {
  white: { fill: '#FFFFFF', mark: '#000000' },
  black: { fill: '#000000', mark: '#FFFFFF' },
} as const;
