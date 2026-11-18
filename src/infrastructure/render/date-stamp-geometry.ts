import type { Rect } from './uniforms';

// 날짜 각인(REQ-006)을 필름 카메라식 7세그먼트 숫자로 그리는 사각형 목록. 폰트 파일 없이 미리보기·저장·테스트가 같은 모양을 낸다.

export const STAMP_COLOR = [1, 0.55, 0.12, 0.95] as const;

//  a
// f b
//  g
// e c
//  d
const DIGITS: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgedc',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
};

/** 사진 영역(image) 오른쪽 아래에 text를 놓는다. 글자 높이는 사진 짧은 변의 4.5% */
export function dateStampRects(text: string, image: Rect): Rect[] {
  const h = Math.min(image.width, image.height) * 0.045;
  const w = h * 0.55;
  const t = h * 0.12;
  const gap = h * 0.22;
  const advance = (ch: string) => (ch === ' ' ? w * 0.6 : ch === "'" ? t * 2 : w) + gap;
  const total = [...text].reduce((sum, ch) => sum + advance(ch), -gap);
  let x = image.x + image.width - h * 1.2 - total;
  const y = image.y + image.height - h * 1.2 - h;
  const rects: Rect[] = [];
  for (const ch of text) {
    if (ch === "'") rects.push({ x, y, width: t, height: h * 0.3 });
    const seg = DIGITS[ch] ?? '';
    const half = (h - t) / 2;
    const add = (dx: number, dy: number, rw: number, rh: number) => rects.push({ x: x + dx, y: y + dy, width: rw, height: rh });
    if (seg.includes('a')) add(t, 0, w - 2 * t, t);
    if (seg.includes('g')) add(t, half, w - 2 * t, t);
    if (seg.includes('d')) add(t, h - t, w - 2 * t, t);
    if (seg.includes('f')) add(0, t / 2, t, half);
    if (seg.includes('b')) add(w - t, t / 2, t, half);
    if (seg.includes('e')) add(0, half + t / 2, t, half);
    if (seg.includes('c')) add(w - t, half + t / 2, t, half);
    x += advance(ch);
  }
  return rects;
}
