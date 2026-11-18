# 구현 계획 — 게이지 요동 수정

- 기준: [brief](../prd/gauge-jitter.md) · 추적: [gauge-jitter.tasks.json](gauge-jitter.tasks.json) · 2026-11-18

## 기술 방향

- `IntensitySlider`가 끌기(`onScrollBeginDrag`~`onScrollEndDrag`)와 관성(`onMomentumScrollBegin`~`onMomentumScrollEnd`) 상태를 기록하고, 그 동안의 `onScroll`만 값으로 바꾼다.
- 테스트 도우미(게이지·화면·디자인 케이스)는 실제 손가락처럼 끌기 시작 이벤트를 먼저 보낸다.

## 태스크

### TASK-001 — 사용자 스크롤만 값으로
- REQ/AC: REQ-001, AC-001, AC-002. 선행: 없음.
- 대상: `src/presentation/components/IntensitySlider.tsx`, `tests/presentation/{gauge,screens}.test.tsx`, `tests/design/design.fixtures.tsx`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-002 — 시뮬레이터 확인
- REQ/AC: REQ-001, AC-003. 선행: TASK-001.
- 절차: 강도를 바꾸고 [이펙트]·[편집]·[필터]를 여러 번 오가며 강도 값을 확인·캡처한다(`docs/verify/B0-*.png`).
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 1개가 AC-001~003과 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
