# 리뷰 — 사진을 밀면 찍은 곳의 점 지도

- 대상: 커밋 a3b879c(TASK-001), 306fdd1(TASK-002), TASK-003 변경(점 41열, 안내 줄바꿈) · 2026-11-19
- 기준: [brief](../prd/photo-map.md), [계획](photo-map.md). 실행 기록 `check --final` valid, 3/3 verified.

## 요구사항 대조

| REQ | 코드 | 근거 |
| --- | --- | --- |
| REQ-001 위치 읽기 | `photo-picker.ts` `exifLocation` → `domain/geo.ts` `fromExifGps` | photo-picker·geo 테스트(AC-001), sentry 테스트(AC-002), 시뮬레이터에서 GPS 넣은 사진이 지도로 나옴 |
| REQ-002 밀어서 지도 | `EditorScreen` 가로 페이지 + `PageDots`, `HoldToCompare` 누름 지연 | 화면 테스트(AC-003·004), 캡처 N1·N3 |
| REQ-003 점 지도 | `dotGrid` + `BundledAtlas` + `DotMap` | geo-atlas 테스트(AC-005), 디자인 케이스 dot-map, 캡처 N2·N5 |
| REQ-004 장소 이름 | `placeLabel`, `formatCoordinate` | geo·geo-atlas 테스트(AC-006), 캡처 N2("제주")·N5("서울") |
| REQ-005 위치 없음 | `DotMap` 안내 | 화면 테스트(AC-007), 캡처 N4 |

## 발견과 수정

- R-1(수정): 위치 없음 안내 둘째 줄이 "없/어요"로 단어 중간에서 끊겼다(N4 첫 캡처). `lineBreakStrategyIOS="hangul-word"`로 고치고 다시 캡처했다.
- R-2(수정): 27열에서는 제주도가 점 몇 개로만 보였다. 육지 격자(0.05°, 약 5.5km)가 허용하는 41열(약 7.5km 간격)로 늘렸다.

## 남은 확인

- 밀 때 원본이 깜박이지 않는지는 캡처로 확인할 수 없다(누름 지연 120ms). 실제 기기에서 확인 필요.
- 실제 iPhone 보관함 사진의 GPS: 사진 선택기에서 "위치가 포함됨"이 켜져 있어야 위치가 온다. 앱 카메라로 찍은 사진은 위치가 없다(안내로 처리).
