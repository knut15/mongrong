# 구현 계획 — 이펙트 기본 끔

- 기준: [brief](../prd/effects-off.md) · 추적: [effects-off.tasks.json](effects-off.tasks.json) · 2026-11-18

## 태스크

### TASK-001 — 기본 효과와 레시피 효과를 모두 끔
- REQ/AC: REQ-001, AC-001, AC-002, AC-003. 선행: 없음.
- 대상: `src/domain/{film-params,recipe}.ts`, 효과 기본값을 전제한 테스트(`tests/domain`, `tests/presentation`, `tests/infrastructure/film-shader.test.ts`).
- 검증: checks `unit-domain`, `unit-shader`, `unit-ui`, `types`, `arch`.

### TASK-002 — 시뮬레이터 확인
- REQ/AC: REQ-001, AC-004. 선행: TASK-001.
- 절차: 편집 화면 [이펙트] 탭 캡처(`docs/verify/H0-*.png`), 캡처는 필수 검사 전에 저장.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 1개가 AC-001~004와 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
