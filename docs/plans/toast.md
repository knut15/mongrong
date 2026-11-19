# 구현 계획 — 알림 메시지를 토스트로

- 기준: [brief](../prd/toast.md) · 추적: [toast.tasks.json](toast.tasks.json) · 2026-11-19

## 기술 방향

- `src/presentation/components/Toast.tsx`: 메시지·`onHide`를 받아 아래쪽에 겹쳐 그린다(`pointerEvents="none"`), React Native `Animated`로 나타나고 사라짐, 2.5초 타이머, `role="status"` + iOS `AccessibilityInfo.announceForAccessibility`. 새 패키지 없음.
- 화면: `EditorScreen`·`HomeScreen`이 `toast` 상태를 갖고, 저장 완료·카메라 없음일 때 안내 상자 대신 토스트를 띄운다. `SourceProblemNotice`는 카메라 없음에서 아무것도 그리지 않는다.

## 태스크

### TASK-001 — 토스트 컴포넌트와 화면 연결
- REQ/AC: REQ-001, AC-001, AC-002, AC-003, AC-004. 선행: 없음.
- 대상: `src/presentation/components/{Toast,index}.tsx`, `src/presentation/screens/{EditorScreen,HomeScreen,SourceProblemNotice}.tsx`, `design.config.cjs`, `tests/design/design.fixtures.tsx`, `tests/presentation/screens.test.tsx`, `docs/design-contract.md`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-002 — 시뮬레이터 확인
- REQ/AC: REQ-001, AC-005. 선행: TASK-001.
- 절차: 첫 화면 [촬영](시뮬레이터는 카메라 없음) → 토스트 캡처, 3초 뒤 사라진 화면 캡처(`docs/verify/K*-*.png`). 캡처는 필수 검사 전에 저장.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 1개가 AC-001~005와 연결된다. 구조 검증(2026-11-19): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
