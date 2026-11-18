# 리뷰 — 원본 비교 구분선

- 날짜 2026-11-18. 구현한 Claude의 자기 리뷰(독립 리뷰 아님). 기준 [brief](../prd/compare-line.md).

| AC | 근거 | 판정 |
| --- | --- | --- |
| AC-001 | 디자인 케이스 `compare-slider/center`: 선 폭 `line.hairline`(1), 색 `color.divider`, 위치 150−0.5 | 확인 |
| AC-002 | `C0`(가늘고 반투명) → `C1-compare-short-line.png` 확대 비교: 사진 밖으로 나간 선이 위아래 약 77px → 38px(화면 픽셀), 손잡이·라벨 그대로 | 확인 |
| AC-003 | 디자인 케이스(300×400, 4:3 → top·bottom 43.75), `compare-divider.test.ts`(세로 사진·비율 없음은 0) | 확인 |

- 새 토큰 `color.divider`는 `color.text`(#F3EEE6)의 55% 불투명도다. 사진 위에서만 쓴다.

- 선 길이는 사진 비율(`photoAspect`)로 계산한다. 미리보기가 사진을 영역 가운데에 맞춰 보여 준다는 전제이며, 시뮬레이터 캡처에서 사진 위아래 빈 공간이 같은 것을 확인했다.
