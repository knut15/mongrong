# 구현 계획 — 사진을 누르고 있으면 원본

- 기준: [brief](../prd/hold-original.md) · 추적: [hold-original.tasks.json](hold-original.tasks.json) · 2026-11-19

## 기술 방향

- 새 공통 컴포넌트 `HoldToCompare`(components): 자식(미리보기)을 감싸 `onPressIn`→원본, `onPressOut`→보정. 스크린리더 활성화는 전환. 원본일 때 "원본" 표시. 화면은 `Pressable`을 직접 쓰지 않는다(디자인 계약).
- `EditorScreen`: [원본] 버튼·`CompareSlider`·`split` 상태를 없애고, 원본일 때 미리보기에 `ORIGINAL_SETTINGS`·각인 없음을 넘긴다. 저장·공유는 늘 보정 설정.
- 정리: `CompareButton`·`CompareSlider` 컴포넌트와 그 테스트·디자인 케이스 제거(쓰는 곳 없음). 렌더러 `drawFilmSplit`과 미리보기 `split`은 남긴다.

## 태스크

### TASK-001 — 누르는 동안 원본, [원본] 버튼·비교선 제거
- REQ/AC: REQ-001, REQ-002, AC-001, AC-002, AC-003, AC-004, AC-005. 선행: 없음.
- 대상: `src/presentation/components/{HoldToCompare,index}.tsx`(새로), `CompareButton.tsx`·`CompareSlider.tsx`(삭제), `src/presentation/screens/EditorScreen.tsx`, `design.config.cjs`, `tests/design/design.fixtures.tsx`, `tests/presentation/{screens.test.tsx,compare.test.tsx,compare-divider.test.ts}`, `docs/design-contract.md`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-002 — 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, AC-006. 선행: TASK-001.
- 절차: 사진을 길게 누르는 동안과 뗀 뒤를 캡처(`docs/verify/M*-*.png`). 캡처는 필수 검사 전에 저장.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 2개가 AC-001~006과 연결된다. 구조 검증(2026-11-19): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
