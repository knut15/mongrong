# 구현 계획 — 편집 도구에 필터 값 보여 주기

- 기준: [brief](../prd/preset-edit-values.md) · 추적: [preset-edit-values.tasks.json](preset-edit-values.tasks.json) · 2026-11-18

## 기술 방향

- 저장하는 값은 그대로 `EditSettings.adjust`지만 뜻이 "필터 값에서 직접 바꾼 양"(델타)이 된다. 기본값 0은 "필터 그대로"다.
- 도메인 함수:
  - `presetToolValues(preset)`: 필터 값을 도구 단위(−100..100)로 바꾼다.
  - `toolValues(preset, intensity, adjust)`: 보이는 값 = round(필터 값 × 강도) + 델타, 범위로 자름.
  - `deltaFor(preset, intensity, key, shown)`: 보이는 값에서 델타를 구한다.
  - `finalParams`: 도구 6개 차원은 `toolValues`에서, 나머지(색조·섀도/하이라이트 색)는 `effectiveParams`에서 가져온다.
- 배율 조정: 채도 0.7 → 1.0(흑백 −1을 담기 위해), 색온도 0.5 → 1.0(석양 0.65를 담기 위해).
- 화면: [편집]은 `toolValues`를 보여 주고, 바꾸면 `deltaFor`로 델타를 저장한다. 프리셋을 바꾸면 델타를 0으로 둔다. 표시점과 되돌리기는 델타 기준이다.

## 태스크

### TASK-001 — 도메인: 필터 값과 델타
- REQ/AC: REQ-001, REQ-002, AC-001, AC-002, AC-003, AC-004, AC-005, AC-006. 선행: 없음.
- 대상: `src/domain/film-params.ts`, `tests/domain/domain.test.ts`, `tests/infrastructure/film-shader.test.ts`.
- 검증: checks `unit-domain`, `unit-shader`, `types-core`, `arch`.

### TASK-002 — 화면: 필터 값 보여 주기와 되돌리기
- REQ/AC: REQ-001, REQ-002, AC-001, AC-005, AC-007, AC-008. 선행: TASK-001.
- 대상: `src/presentation/screens/EditorScreen.tsx`, `tests/presentation/screens.test.tsx`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-003 — 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, AC-009. 선행: TASK-002.
- 절차: 봄·겨울을 각각 고르고 [편집] 값을 캡처한 뒤, 밝기를 바꾸고 되돌리기를 확인한다(`docs/verify/60-*.png`).
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 2개의 문장이 AC-001~009와 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
