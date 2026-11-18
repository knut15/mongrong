# 구현 계획 — 필름마다 레시피 3개

- 기준: [brief](../prd/recipes-per-film.md) · 추적: [recipes-per-film.tasks.json](recipes-per-film.tasks.json) · 2026-11-18

## 기술 방향

- 도메인 `src/domain/recipe.ts`: 레시피 48개, `recipesFor(presetId)`. `applyRecipe`는 지금처럼 레시피의 필름을 쓰는데, 화면이 고른 필름의 레시피만 보여 주므로 필름이 바뀌지 않는다.
- 화면 `EditorScreen`: 레시피 줄을 `recipesFor(settings.presetId)`로 바꾼다. 제목 줄은 두지 않는다(사용자 요청, 전환 시 높이 차이).

## 태스크

### TASK-001 — 레시피 48개
- REQ/AC: REQ-001, AC-001, AC-002. 선행: 없음.
- 대상: `src/domain/recipe.ts`, `tests/domain/recipe.test.ts`, `tests/infrastructure/film-shader.test.ts`.
- 검증: checks `unit-domain`, `unit-shader`, `types-core`, `arch`.

### TASK-002 — 고른 필름의 레시피 줄
- REQ/AC: REQ-002, AC-003, AC-004, AC-005. 선행: TASK-001.
- 대상: `src/presentation/screens/EditorScreen.tsx`, `tests/presentation/screens.test.tsx`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-003 — 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, AC-006. 선행: TASK-002.
- 절차: 일본·흑백 필름에서 [레시피] 줄을 캡처하고 하나를 적용해 필름이 그대로인지 확인한다(`docs/verify/D0-*.png`).
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 2개가 AC-001~006과 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
