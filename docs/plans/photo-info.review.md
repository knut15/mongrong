# 리뷰 — 지도 페이지에 행정구역 이름과 촬영 정보

- 대상: 64f4632(TASK-001), 4dde048(TASK-002), TASK-003·004 커밋 · 2026-11-19
- 기준: [brief](../prd/photo-info.md), [계획](photo-info.md). 실행 기록 `check --final` valid, 4/4 verified.

## 요구사항 대조

| REQ | 코드 | 근거 |
| --- | --- | --- |
| REQ-001 행정동 이름 | `BundledAtlas.regionAt`, `EditorScreen` placeName | geo-atlas 테스트(남양주 와부읍·분당·서울 중구·제주, 바다·도쿄 null), 화면 테스트, 캡처 P2 |
| REQ-002 촬영 정보 | `domain/camera.ts`, `photo-picker.ts` `exifCamera`, `DotMap` details | camera·photo-picker 테스트, 화면 테스트, 캡처 P2 |
| REQ-003 페이지 점 간격 | `PageDots` 폭 24pt + hitSlop | 디자인 케이스 page-dots, 캡처 P1 |
| REQ-004 출처 | `DotMap` `MAP_CREDIT`, README | 디자인 케이스 dot-map, 캡처 P2 |
| REQ-005 점 크기 | `dotScale`(0.62→0.2), 찍은 위치 1.1 | 디자인 케이스 dot-map(가장자리 < 옆 점 < 찍은 위치), 캡처 P2 |

## 발견과 수정

- R-1(수정): 경계 단순화가 닫힌 고리(첫 점 = 끝 점)에서 기준선 길이가 0이 되어 적용되지 않았다(점 75만 개 그대로). 첫 점에서 가장 먼 점으로 나눠 줄이도록 고쳐 12만 개(527KB)가 됐다.
- R-2(수정): 좌표 줄에 촬영 시각이 붙으면서 photo-map 화면 테스트의 기대값을 새 형식으로 바꿨다.

## 남은 확인

- 시뮬레이터 캡처의 촬영 시각(2012.08.08)은 시뮬레이터 샘플 사진의 원래 날짜다. 앱이 EXIF를 그대로 읽은 결과다.
- 경계는 약 100m 정밀도라, 동 경계 바로 옆에서는 옆 동 이름이 나올 수 있다.
