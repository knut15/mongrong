# 구현 계획 — 되돌리기를 아이콘 하나로

- 기준: [brief](../prd/icon-reset.md) · 추적: [icon-reset.tasks.json](icon-reset.tasks.json) · 2026-11-18

## 태스크

### TASK-001 — 아이콘 버튼과 되돌리기 교체
- REQ/AC: REQ-001, AC-001, AC-002, AC-003. 선행: 없음.
- 대상: `src/presentation/components/IconButton.tsx`(SF Symbol, 44pt 원형, disabled), `design.config.cjs`·`tests/design/design.fixtures.tsx`(icon-button: enabled·disabled), `src/presentation/screens/EditorScreen.tsx`, `tests/presentation/screens.test.tsx`, `docs/design-contract.md`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-002 — 시뮬레이터 확인
- REQ/AC: REQ-001, AC-004. 선행: TASK-001.
- 절차: [편집]에서 값을 바꾸고 아이콘을 눌러 되돌아가는지 캡처한다(`docs/verify/70-*.png`).
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ-001의 문장이 AC-001~004와 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
