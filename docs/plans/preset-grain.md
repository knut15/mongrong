# 구현 계획 — 필터마다 다른 그레인

- 기준: [brief](../prd/preset-grain.md) · 추적: [preset-grain.tasks.json](preset-grain.tasks.json) · 2026-11-18

## 기술 방향

- `FilmParams`에 `grain`(세기)과 `grainCells`(긴 변 기준 입자 칸 수, 작을수록 굵음)를 더한다. 원본 값(IDENTITY)은 세기 0이다.
- `effectiveParams`는 그레인을 강도로 섞지 않고 필터 값을 그대로 둔다. `finalParams`는 그레인 도구(배율 1.5, 0~100)를 다른 도구와 같은 델타 규칙으로 더하되, 강도는 곱하지 않는다.
- 셰이더: 고정 상수 `GRAIN_CELLS_ON_LONG_EDGE` 대신 uniform `grainCells`를 쓴다. `filmUniforms`는 그레인 효과가 꺼져 있으면 세기 0, 켜져 있으면 `finalParams.grain`을 넘긴다.
- 화면: [편집] 도구 목록에 그레인을 더한다(SF Symbol `aqi.medium`).

## 태스크

### TASK-001 — 필터별 그레인 값과 셰이더 연결
- REQ/AC: REQ-001, REQ-002, AC-001, AC-002, AC-003, AC-005, AC-006. 선행: 없음.
- 대상: `src/domain/{preset,film-params}.ts`, `src/infrastructure/render/{film-shader,uniforms}.ts`, `tests/domain/domain.test.ts`, `tests/infrastructure/film-shader.test.ts`.
- 검증: checks `unit-domain`, `unit-shader`, `types-core`, `arch`.

### TASK-002 — [편집] 그레인 도구
- REQ/AC: REQ-002, AC-004. 선행: TASK-001.
- 대상: `src/presentation/screens/EditorScreen.tsx`, `tests/presentation/screens.test.tsx`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-003 — 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, AC-007. 선행: TASK-002.
- 절차: 같은 사진에서 흑백·아침을 확대 캡처해 입자를 비교하고, 그레인 도구를 조절·되돌리기한다(`docs/verify/80-*.png`).
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 2개의 문장이 AC-001~007과 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
