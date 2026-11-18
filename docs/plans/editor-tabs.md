# 구현 계획 — 편집 화면 탭 구조, 편집 도구, 원본 비교

- 기준: [brief](../prd/editor-tabs.md) · 추적: [editor-tabs.tasks.json](editor-tabs.tasks.json) · 2026-11-18

## 기술 방향

- 도메인: `Adjustments`(6개 값)와 `DEFAULT_ADJUSTMENTS`, `clampAdjustments`, `finalParams(preset, intensity, adjust)`를 둔다. `finalParams`는 `effectiveParams` 결과에 편집 값을 셰이더 단위로 더한다. 셰이더는 바꾸지 않는다(밝기→노출, 대비, 채도, 색온도, 바랜, 비네팅).
- `EditSettings`에 `adjust`를 더한다. 저장 유스케이스는 설정을 그대로 렌더러에 넘기므로 바뀌지 않는다. `filmUniforms`가 `finalParams`를 쓴다.
- 화면: 공통 컴포넌트 `TabBar`(role tablist/tab), `ToolButton`(SF Symbol 아이콘·이름·표시점, selected), `CompareButton`(누르는 동안 / 스크린리더 활성화 토글)을 디자인 계약에 더한다. `EditorScreen`은 탭 상태와 고른 도구를 들고 있고, 원본 비교 중에는 미리보기에 `ORIGINAL_SETTINGS`를 넘긴다. 배치: 위 막대 [다른 사진]·[원본] → 미리보기 → 안내 → 탭 내용 → 탭 막대 → [공유]·[저장]. 편집 도구 슬라이더는 `IntensitySlider`에 이름·범위를 받는 선택 prop을 더해 재사용한다.

## 태스크

### TASK-001 — 편집 값 도메인과 셰이더 연결
- REQ/AC: REQ-002, AC-003, AC-004, AC-006, AC-007. 선행: 없음.
- 대상: `src/domain/film-params.ts`, `src/infrastructure/render/uniforms.ts`, `tests/domain/domain.test.ts`, `tests/infrastructure/film-shader.test.ts`.
- 완료 조건: 편집 0이면 기존 값과 같음, 범위 자르기, 밝기 +50이 더 밝은 픽셀, 강도 0에서도 대비 +40 반영.
- 검증: checks `unit-domain`, `unit-shader`, `types-core`, `arch`.

### TASK-002 — 탭·도구·비교 공통 컴포넌트
- REQ/AC: REQ-001, REQ-002, REQ-003(기반, AC는 TASK-003). 선행: 없음.
- 대상: `src/presentation/components/{TabBar,ToolButton,CompareButton}.tsx`, `design.config.cjs`, `tests/design/design.fixtures.tsx`, `docs/design-contract.md`.
- 완료 조건: tab(selected·unselected), tool(idle·selected·changed), compare(idle·holding) 케이스가 첫 시도에 통과.
- 검증: checks `design-cases`, `lint`, `types`.

### TASK-003 — 편집 화면 재구성
- REQ/AC: REQ-001, REQ-002, REQ-003, AC-001, AC-002, AC-004, AC-005, AC-008, AC-009. 선행: TASK-001, TASK-002.
- 대상: `src/presentation/screens/EditorScreen.tsx`, `tests/presentation/screens.test.tsx`.
- 완료 조건: 위 AC 화면 테스트와 기존 편집 화면 테스트(다른 사진 고르기·저장·공유·안내)가 통과.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-004 — 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, REQ-003, AC-010. 선행: TASK-003.
- 절차: 탭 3개, 밝기 슬라이더 조절, 원본 비교 누르는 중 캡처(`docs/verify/40-*.png`)를 직접 확인한다.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 3개의 문장이 AC-001~010과 모두 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
