# 구현 계획 — 사진 정보를 지도 위 반투명 레이어로

- 기준: [brief](../prd/info-overlay.md) · 추적: [info-overlay.tasks.json](info-overlay.tasks.json) · 2026-11-19

## 기술 방향

- `DotMap`: 지도 영역이 카드 전체(여백 `space.lg`)를 쓰고, 정보는 카드 아래쪽에 `position: absolute` 레이어(받침 `scrim`, 글자 `onScrim`, 반경 `radius.md`)로 겹친다. 좌표 문구와 `cameraLine` 사용을 뺀다. props는 `placeName`, `summary`(날짜·설정 한 줄), `details`(렌즈 등)로 정리한다.
- `EditorScreen`: `summary = [formatTakenAt, settingsLine].join(' · ')`, `details = [lensLine]`.

## 태스크

### TASK-001 — 반투명 정보 레이어
- REQ/AC: REQ-001, REQ-002, AC-001, AC-002, AC-003, AC-004. 선행: 없음.
- 대상: `src/presentation/components/DotMap.tsx`, `src/presentation/screens/EditorScreen.tsx`, `tests/design/design.fixtures.tsx`, `tests/presentation/screens.test.tsx`, `docs/design-contract.md`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-002 — 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, AC-005. 선행: TASK-001.
- 절차: 남양주 사진과 위치 없는 사진의 정보 페이지 캡처(`docs/verify/Q*-*.png`)를 직접 확인한다. 캡처는 필수 검사 전에 저장한다. 끝나면 아이폰에 다시 설치한다.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 2개가 AC-001~005와 연결된다.
