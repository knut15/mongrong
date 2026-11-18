# 구현 계획 — 편집 화면에서 바로 다른 사진 고르기

- 기준: [docs/prd/editor-repick.md](../prd/editor-repick.md) (해시는 tasks.json)
- 추적: [editor-repick.tasks.json](editor-repick.tasks.json)
- 상태: 구현 준비 · 2026-11-18
- 저장소: `~/workspace/mongrong`, 미커밋. v1 계획은 8/8 verified 상태다.

## 1. 기술 방향

- 사진 고르기 유스케이스 `pickPhoto`(src/application)는 그대로 재사용한다. 결과 분류와 실패 보고를 이미 맡고 있다.
- `EditorScreen`에 `pick: () => Promise<PickOutcome>` prop을 더하고, 화면 안 상태로 현재 사진을 들고 있는다. `onBack`은 쓰지 않으므로 없앤다. 미리보기 실패 안내의 [다른 사진 고르기]도 같은 고르기를 쓴다.
- `src/app/edit.tsx`는 `container.pick`을 넘기고, 고른 사진을 `photoSession`에도 반영한다.
- 미리보기 실패 보고는 새 사진에서 다시 한 번 보고할 수 있게 사진별로 초기화한다.

## 2. 추적

| PRD | 태스크 | 판정 |
| --- | --- | --- |
| REQ-001 / AC-001~005 | TASK-001(구현·화면 테스트), TASK-002(시뮬레이터) | 화면 테스트, 캡처 |

## 3. 태스크

### TASK-001 — 편집 화면에서 사진 바꾸기

- 목적·REQ/AC: REQ-001, AC-001, AC-002, AC-003, AC-004, AC-005.
- 선행: 없음.
- 대상: `src/presentation/screens/EditorScreen.tsx`, `src/app/edit.tsx`, `tests/presentation/screens.test.tsx`.
- 구현: `pick` prop과 현재 사진 상태를 추가한다. 고르기 진행 상태와 저장·공유 진행 상태가 서로를 막게 한다. 결과에 따라 안내를 보여 준다. 새 사진이면 결과 안내와 미리보기 실패 상태를 지운다.
- 완료 조건: AC-001~005 화면 테스트 통과, 기존 v1 화면 테스트 통과, 디자인 케이스·lint·타입·아키텍처 통과.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-002 — 시뮬레이터 확인

- 목적·REQ/AC: REQ-001, AC-001.
- 선행: TASK-001.
- 절차: 개발 빌드에서 사진 A를 고르고 프리셋을 바꾼 뒤 [다른 사진] → 사진 B를 고른다. 첫 화면을 거치지 않고 B가 같은 프리셋으로 보이는지 캡처해 직접 확인한다(`docs/verify/20-*.png`).
- 검증: checks `check-all`, `test-all`.

## 4. 검토

- 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0. 내용 검토: REQ-001의 모든 문장이 AC-001~005 중 하나와 연결된다. 큰 기능 조건(여러 화면, 데이터 변경, 외부 연동)에 해당하지 않아 brief로 충분하다.
