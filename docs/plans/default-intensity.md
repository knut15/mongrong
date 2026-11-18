# 구현 계획 — 필름 강도 기본 70

- 기준: [brief](../prd/default-intensity.md) · 추적: [default-intensity.tasks.json](default-intensity.tasks.json) · 2026-11-18

## 태스크

### TASK-001 — 기본 강도 70과 필름 선택 시 70
- REQ/AC: REQ-001, AC-001, AC-002, AC-003. 선행: 없음.
- 대상: `src/domain/film-params.ts`(`DEFAULT_INTENSITY`, `DEFAULT_SETTINGS`), `src/presentation/screens/EditorScreen.tsx`(필름 선택), 강도 100을 전제한 테스트.
- 검증: checks `unit-domain`, `unit-ui`, `unit-app`, `unit-render`, `design-cases`, `lint`, `types`, `arch`.

### TASK-002 — 시뮬레이터 확인
- REQ/AC: REQ-001, AC-004. 선행: TASK-001.
- 절차: 편집 화면 진입 → 강도 확인, 강도 변경 후 다른 필름 선택 → 70 확인(`docs/verify/E0-*.png`).
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 1개가 AC-001~004와 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
