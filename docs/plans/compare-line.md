# 구현 계획 — 원본 비교 구분선

- 기준: [brief](../prd/compare-line.md) · 추적: [compare-line.tasks.json](compare-line.tasks.json) · 2026-11-18

## 태스크

### TASK-001 — 구분선 굵기·색
- REQ/AC: REQ-001, REQ-002, AC-001, AC-002, AC-003. 선행: 없음.
- 대상: `src/presentation/theme/tokens.ts`(`color.divider`), `src/presentation/components/CompareSlider.tsx`(사진 비율 `photoAspect` prop로 선 길이 계산), `src/presentation/screens/EditorScreen.tsx`, `tests/design/design.fixtures.tsx`, `docs/design-contract.md`.
- 절차: 토큰 추가 → 선 스타일 변경 → 디자인 케이스에 선 폭·색 검사 → 시뮬레이터 캡처(`docs/verify/C0-*.png`).
- 검증: checks `design-cases`, `unit-ui`, `lint`, `types`, `check-all`, `test-all`.

## 검토

- REQ 2개가 AC-001~003과 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
