# 구현 계획 — 탭 디자인 다듬기

- 기준: [brief](../prd/tab-polish.md) · 추적: [tab-polish.tasks.json](tab-polish.tasks.json) · 2026-11-20 · 브랜치 `feat/tab-polish`(`feat/toy-macro-lens-wide` 위)
- 시안: [MONGRONG 편집 정보·프레임 시안](https://claude.ai/artifact/1MDreGAFkgqNrdXxidvJiD) 넷째 줄

## 기술 방향

- 동작과 설정은 바꾸지 않고 `src/presentation`만 고친다. 새 색 토큰은 만들지 않고 지금 팔레트(`surface`·`surfaceRaised`·`border`·`accent`·`scrim`·`onScrim`)를 쓴다.
- 공통 컴포넌트를 시안 모양으로 바꾼다: `TabBar`(둥근 묶음, 아이콘 선택값, 작은 크기), `ToolButton`(둥근 사각 타일, 켠 점은 오른쪽 위, switch 역할 선택값), `PresetChip`(세로로 긴 썸네일에 이름 겹침), `IntensitySlider`·`StepGauge`(카드 바탕, 값 가운데, 이름 글자 없음, 오른쪽 위 부속 자리), 새 `ShareButton`(원 세 개와 선 두 개를 View로 그림. SF Symbol에 없는 모양이다).
- `EditorScreen`: 탭 이름 영어, 이펙트 탭을 타일 한 줄 + 선택된 타일의 카드로 재구성, 편집 탭의 되돌리기를 카드 부속으로, 조작 카드 아래 간격을 한 값으로.

## 태스크

### TASK-001 — 공통 컴포넌트 다듬기
- REQ/AC: REQ-001, REQ-002, REQ-003, REQ-005, REQ-006, AC-003, AC-009. 선행: 없음.
- 대상: `src/presentation/components/TabBar.tsx`, `ToolButton.tsx`, `PresetChip.tsx`, `IntensitySlider.tsx`, `StepGauge.tsx`, `ShareButton.tsx`(새), `index.ts`, `design.config.cjs`, `docs/design-contract.md`, `tests/design/design.fixtures.tsx`.
- 검증: checks `design-cases`, `types`, `lint`.

### TASK-002 — 편집 화면 세 탭 재구성
- REQ/AC: REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, AC-001, AC-002, AC-004, AC-005, AC-006, AC-007, AC-008. 선행: TASK-001.
- 대상: `src/presentation/screens/EditorScreen.tsx`, `tests/presentation/*.test.tsx`.
- 검증: checks `screen-tests`, `design-cases`, `types`, `lint`.

### TASK-003 — 시뮬레이터 확인과 전체 검사
- REQ/AC: REQ-006, AC-009, AC-010. 선행: TASK-002.
- 절차: iPhone 18 Pro 시뮬레이터에서 세 탭을 캡처해 `docs/verify/`에 두고 직접 열어 시안과 대조한다.
- 검증: checks `verify`, `design-cases`. 캡처 확인은 실행 기록에 적는다.
