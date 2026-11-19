# 구현 계획 — 토스트 애니메이션

- 기준: [brief](../prd/toast-motion.md) · 추적: [toast-motion.tasks.json](toast-motion.tasks.json) · 2026-11-19

## 태스크

### TASK-001 — 스프링으로 나타나고 내려가며 사라짐, 동작 줄이기 대응
- REQ/AC: REQ-001, AC-001, AC-002. 선행: 없음.
- 대상: `src/presentation/components/Toast.tsx`, `tests/presentation/toast.test.tsx`. React Native `Animated`(새 패키지 없음).
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-002 — 시뮬레이터 확인
- REQ/AC: REQ-001, AC-003. 선행: TASK-001.
- 절차: 첫 화면 [촬영] 직후와 0.5초 뒤 캡처(`docs/verify/L*-*.png`). 캡처는 필수 검사 전에 저장.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 1개가 AC-001~003과 연결된다. 구조 검증(2026-11-19): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
