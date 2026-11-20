# 구현 계획 — 와이드 위치 맞추기, 토이 필름 3종, 접사, 렌즈 필터

- 기준: [PRD](../prd/toy-macro-lens-wide.md) · 추적: [toy-macro-lens-wide.tasks.json](toy-macro-lens-wide.tasks.json) · 2026-11-20 · 브랜치 `feat/toy-macro-lens-wide`(release에서 분기)
- 시안: [MONGRONG 편집 정보·프레임 시안](https://claude.ai/artifact/1MDreGAFkgqNrdXxidvJiD) 셋째 줄

## 기술 방향

- 설정(`EditSettings`)에 세 필드를 더한다: `wideOffset`(−100..100, 0 가운데), `macro`(`{ on, x, y, level }`, x·y는 사진이 보이는 자리 기준 0..1, level 1..10), `lens`(`{ nd: 0|1|2|3, cpl: number|null, uv: boolean }`, nd는 스톱 수, cpl은 각도 또는 끔). 필름·레시피를 바꿀 때는 프레임처럼 지금 값을 넘겨 유지한다(`applyRecipe(recipe, keep)`).
- 와이드 위치: `frameLayout(frame, photo, wideOffset)`이 `image` 자리를 남는 길이의 절반 × 위치만큼 옮긴다. 미리보기 배치(`fitFrame`: 프레임까지 상자 안에 맞춤)를 도메인으로 옮겨 렌더와 화면(접사 패드 자리, 끌기 거리 → 위치 환산)이 같은 계산을 쓴다.
- 흐림(토이 가장자리, 접사): 셰이더에 둘째 자식 `blurred`(원본을 줄여 한 번 흐리게 만든 이미지)를 넘기고, 셰이더 안에서 거리 마스크로 선명한 이미지와 섞는다. 초점을 끄는 동안에는 uniform만 바뀌어 빠르다. 흐림 세기(사진 긴 변 대비 시그마)는 도메인 `blurShare(settings)`가 정하고, 0이면 흐린 이미지를 만들지 않고 원본을 둘째 자식으로 넘긴다(결과가 입력과 같다). 저장은 원본을 미리보기 크기(긴 변 1600)로 줄여 흐리게 한 이미지를 쓴다(흐린 그림은 고해상도 정보가 없어 결과가 같다).
- 토이 필름: `FilmParams`에 `edgeBlur`(가장자리 흐림 섞는 양)와 `leak`(필름 자체 빛샘)를 더한다. 강도에 따라 0까지 선형으로 줄어든다. 색은 기존 값(대비·채도·섀도/하이라이트 색·비네팅)으로 만든다.
- 렌즈 필터: 셰이더 맨 앞(필름 보정 전)에서 적용한다. uniform `ndStops`·`cpl`(0..1)·`uv`(0|1)가 모두 0이면 입력 그대로다.
- 화면: 와이드 끌기는 사진 쪽을 감싼 `PanResponder`(잘리는 방향으로 움직일 때만 잡는다)와 '위치' 눈금. 접사 패드(`FocusPad`)와 단계 게이지(`StepGauge`)는 새 공통 컴포넌트다. 미리보기에 `cropGuide`(안내선 색) 속성을 더해 끄는 동안 잘려 나갈 부분과 테두리를 그린다.

## 태스크

### TASK-001 — 설정·배치·필름·레시피(도메인)
- REQ/AC: REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, AC-001, AC-004. 선행: 없음.
- 대상: `src/domain/film-params.ts`(새 설정 필드, 기본·원본 값, `blurShare`, 강도에 따른 `edgeBlur`·`leak`), `src/domain/frame.ts`(`wideOffset`, `wideAxis`, `fitFrame`), `src/domain/preset.ts`(토이 3종, `edgeBlur`·`leak`), `src/domain/recipe.ts`(토이 레시피 9개, `applyRecipe`가 지금 설정 유지), `tests/domain/*`.
- 검증: checks `domain-tests`, `core-types`, `arch`.

### TASK-002 — 셰이더와 그리기(렌더)
- REQ/AC: REQ-001, REQ-002, REQ-003, REQ-004, AC-003, AC-005, AC-008, AC-009, AC-010, AC-011. 선행: TASK-001.
- 대상: `src/infrastructure/render/film-shader.ts`(렌즈 필터, 흐림 섞기, 필름 빛샘), `uniforms.ts`, `skia-renderer.ts`(흐린 이미지 만들기, 둘째 자식, 안내선, 저장 경로), `FilmPreview.tsx`(흐린 이미지 캐시, `cropGuide`), `tests/infrastructure/film-shader.test.ts`·`skia-renderer.test.ts`.
- 검증: checks `infra-tests`, `app-tests`, `types`, `lint`.

### TASK-003 — 와이드 끌기와 토이 필름 표시(화면)
- REQ/AC: REQ-001, REQ-002, AC-002, AC-003, AC-004. 선행: TASK-001, TASK-002.
- 대상: `src/presentation/screens/EditorScreen.tsx`(끌기, '위치' 눈금, 안내 문구, 다른 사진이면 가운데로, 레시피·필름 변경 때 유지), `src/presentation/components/PresetChip.tsx`('새' 표시), `tests/presentation/screens.test.tsx`, `tests/design/design.fixtures.tsx`·`design.config.cjs`(preset-chip 새 상태).
- 검증: checks `screen-tests`, `design-cases`, `types`, `lint`.

### TASK-004 — 접사 패드와 흐림 정도(화면)
- REQ/AC: REQ-003, REQ-006, AC-006, AC-007, AC-013. 선행: TASK-001, TASK-002.
- 대상: `src/presentation/components/FocusPad.tsx`(새), `StepGauge.tsx`(새), `components/index.ts`, `EditorScreen.tsx`(접사 토글, 패드 자리 = `fitFrame`의 사진 자리), `design.config.cjs`·`docs/design-contract.md`·`tests/design/design.fixtures.tsx`, `tests/presentation/screens.test.tsx`.
- 검증: checks `screen-tests`, `design-cases`, `types`, `lint`.

### TASK-005 — 렌즈 필터와 편집 내역(화면)
- REQ/AC: REQ-004, REQ-005, AC-011, AC-012. 선행: TASK-001, TASK-002.
- 대상: `EditorScreen.tsx`(렌즈 필터 토글, ND 단계, CPL 회전, 이펙트 패널 세로 스크롤), `EditSummary.tsx`(켠 항목 줄), `tests/presentation/screens.test.tsx`.
- 검증: checks `screen-tests`, `design-cases`, `types`, `lint`.

### TASK-006 — 시뮬레이터 확인과 전체 검사
- REQ/AC: REQ-006, AC-013, AC-014. 선행: TASK-003, TASK-004, TASK-005.
- 절차: iPhone 18 Pro 시뮬레이터에서 와이드 끌기, 토이 3종, 접사 패드, 렌즈 필터, 저장 결과를 캡처해 `docs/verify/`에 두고 직접 연다. 프로젝트 `CLAUDE.md`의 낡은 CI 기록("원격 실행은 아직 확인 안 함")을 고친다.
- 검증: checks `verify`, `design-cases`. 캡처 확인은 실행 기록에 적는다.
