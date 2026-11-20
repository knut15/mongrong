# 구현 계획 — 태스크 없이 한 지난 작업 정리

- 기준: [brief](../prd/untracked-fixes.md) · 추적: [untracked-fixes.tasks.json](untracked-fixes.tasks.json) · 2026-11-20

## 기술 방향

- 코드는 바꾸지 않는다. 이미 커밋된 작업을 하나씩 태스크로 나누고, 그 작업을 확인하는 검사를 현재 코드에서 다시 실행해 `untracked-fixes.execution.json`에 근거를 남긴다.
- 시뮬레이터 캡처는 커밋 당시 남긴 것(`docs/verify/I0·I1`, `J0·J1`, `Q2`)을 가리킨다. 이번에 다시 찍지 않는다.

## 태스크

### TASK-001 — 선택된 탭 칸에 옅은 강조색 (`dd2ba45`)
- REQ/AC: REQ-001, AC-001. 선행: 없음.
- 대상: `src/presentation/components/TabBar.tsx`, `src/presentation/theme/palettes.ts`, `tests/design/design.fixtures.tsx`.
- 검증: checks `design-cases`.

### TASK-002 — 편집 화면 테마 버튼 (`d950f61`)
- REQ/AC: REQ-002, AC-002. 선행: 없음.
- 대상: `src/app/edit.tsx`, `src/presentation/screens/EditorScreen.tsx`, `tests/presentation/screens.test.tsx`.
- 검증: checks `unit-ui`.

### TASK-003 — 테마 파일 지연 열기 (`ebd0543`)
- REQ/AC: REQ-003, AC-003. 선행: 없음.
- 대상: `src/infrastructure/device/theme-store.ts`, `tests/infrastructure/theme-store.test.ts`.
- 검증: checks `unit-infra`.

### TASK-004 — README (`97f1094`)
- REQ/AC: REQ-004, AC-004. 선행: 없음.
- 대상: `README.md`.
- 검증: checks `doc`.

### TASK-005 — 멀수록 흐려지는 점 (`4fba15c`)
- REQ/AC: REQ-005, AC-005. 선행: 없음.
- 대상: `src/presentation/components/DotMap.tsx`, `tests/design/design.fixtures.tsx`, `docs/verify/Q2-dot-fade.png`.
- 검증: checks `design-cases`.

### TASK-006 — 프로젝트 CLAUDE.md (`989a408`)
- REQ/AC: REQ-006, AC-006. 선행: 없음.
- 대상: `CLAUDE.md`.
- 검증: checks `doc`.

### TASK-007 — 현재 코드 전체 검사
- REQ/AC: REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, AC-007. 선행: TASK-001, TASK-002, TASK-003, TASK-004, TASK-005, TASK-006.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 6개가 각각 하나의 태스크와 AC-001~006에 연결되고, AC-007은 TASK-007이 맡는다.
- 앞으로는 작은 수정도 먼저 태스크를 만들고 커밋한다.
