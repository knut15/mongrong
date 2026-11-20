// 사진 프레임(edit-info-frames)의 저장 결과 색과 글꼴. 화면 테마가 아니라 사진 결과물의 일부라 테마를 따르지 않는다.

/** 프레임 바탕(흰 여백) */
export const FRAME_PAPER = '#FFFFFF';
/** 첫 줄 글자 */
export const FRAME_INK = '#111111';
/** 둘째 줄(촬영 설정) 글자 */
export const FRAME_INK_MUTED = '#3A3A3A';
/** iOS 시스템 글꼴. 가는 글자(Shot on), 굵은 글자(모델), 보통(설정) */
export const FRAME_FONT_FAMILY = 'Helvetica Neue';
export const FRAME_WEIGHT = { lead: '300', strong: '700', detail: '400' } as const;
