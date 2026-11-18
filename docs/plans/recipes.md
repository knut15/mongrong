# 구현 계획 — 레시피

- 기준: [brief](../prd/recipes.md) · 추적: [recipes.tasks.json](recipes.tasks.json) · 2026-11-18

## 기술 방향

- 도메인 `src/domain/recipe.ts`: `Recipe`, `RECIPES`(20개), `applyRecipe(recipe)`(델타는 `deltaFor`로 계산), `matchesRecipe(settings, recipe)`.
- 화면: [필터] 탭 위에 기존 `TabBar`로 [필름 | 레시피] 전환, 레시피 줄은 기존 `PresetChip`(썸네일 = 레시피 설정의 미리보기)을 쓴다. 새 공통 컴포넌트는 만들지 않는다.

## 태스크

### TASK-001 — 레시피 데이터와 적용 규칙
- REQ/AC: REQ-001, AC-001, AC-002, AC-003. 선행: 없음.
- 대상: `src/domain/{recipe,index}.ts`, `tests/domain/recipe.test.ts`, `tests/infrastructure/film-shader.test.ts`.
- 검증: checks `unit-domain`, `unit-shader`, `types-core`, `arch`.

### TASK-002 — [필터] 탭 레시피 줄
- REQ/AC: REQ-002, AC-004, AC-005, AC-006. 선행: TASK-001.
- 대상: `src/presentation/screens/EditorScreen.tsx`, `tests/presentation/screens.test.tsx`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-003 — 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, AC-007. 선행: TASK-002.
- 절차: [레시피]로 전환해 줄을 캡처하고, 레시피 2개를 적용해 미리보기와 [편집] 값을 캡처한다(`docs/verify/A0-*.png`).
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 2개의 문장이 AC-001~007과 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
