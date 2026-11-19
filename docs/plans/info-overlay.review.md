# 리뷰 — 사진 정보를 지도 위 반투명 레이어로

- 대상: 9388109(TASK-001), TASK-002 캡처 · 2026-11-19. 실행 기록 `check --final` valid, 2/2 verified, 전체 테스트 227 passed.
- REQ-001: `DotMap` 지도 `flex:1·margin`, 정보 `position:absolute`·scrim/onScrim, 글자 15/12 — 디자인 케이스 dot-map, 캡처 Q1.
- REQ-002: `EditorScreen` summary(시각·설정 한 줄)·details(다른 렌즈), 카메라 모델 줄·위경도 없음 — 화면 테스트, 캡처 Q1.
- 발견한 결함 없음. 위치 없는 사진의 레이어는 화면 테스트·디자인 케이스로 확인했고 캡처는 하지 않았다.
