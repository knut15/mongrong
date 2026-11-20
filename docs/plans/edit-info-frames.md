# 구현 계획 — 편집 내역 페이지와 사진 프레임

- 기준: [brief](../prd/edit-info-frames.md) · 추적: [edit-info-frames.tasks.json](edit-info-frames.tasks.json) · 2026-11-20 · 브랜치 `feat/edit-info-frames`(chore/project-tooling 위, release에서 분기)
- 시안: [MONGRONG 편집 정보·프레임 시안](https://claude.ai/artifact/1MDreGAFkgqNrdXxidvJiD)

## 기술 방향

- 도메인(`src/domain/frame.ts` 새 파일): `FrameStyle = 'none' | 'camera' | 'wide'`를 `EditSettings.frame`으로 둔다. `frameLayout(frame, photoSize)`이 출력 크기, 사진이 보이는 자리(`photo`), 원본 전체가 놓일 자리(`image`, 와이드는 잘라 내려고 photo보다 크다), 글자 자리(`caption`)를 픽셀로 돌려준다. `frameCaption(camera, exifDate)`가 두 줄 글자를 만든다. 순수 함수라 도메인 테스트로 확인한다.
- 렌더(`skia-renderer.ts`): `drawFilm`에 `imageRect`(원본이 놓일 자리)를 선택값으로 더해 와이드 자르기를 한다. `drawFramed`가 흰 바탕 → `drawFilm` → 글자를 그린다. 저장은 `frameLayout(exportSize(사진))`의 출력 크기로 표면을 만든다. 미리보기(`FilmPreview`)는 출력 크기 전체를 상자에 맞춘 뒤 같은 `drawFramed`로 그린다. 글자는 Skia `matchFont`(시스템 글꼴)로 그린다. `blur` 값을 받으면 미리보기 전체를 Skia 이미지 필터로 흐리게 그린다(편집 내역 배경).
- 화면: `EditorScreen`의 `Page`를 `photo | edits | map`으로 늘린다. 편집 내역은 `src/presentation/screens/EditSummary.tsx`(화면 전용, 다이얼·눈금 포함)에 둔다. 이펙트 탭의 프레임 선택은 새 공통 컴포넌트 `ChoiceGroup`(radio 그룹, 선택 상태)으로 만든다. 레시피 선택 때 `frame`은 지금 값을 유지한다.
- 토큰: 새 색은 `palettes.ts`의 사진 위 키(`scrim`·`onScrim`·`divider`)를 쓴다. 프레임 흰색·글자색은 저장 결과 그림이라 화면 토큰이 아닌 렌더 상수(`date-stamp-geometry.ts`의 `STAMP_COLOR`처럼)로 둔다.

## 태스크

### TASK-001 — 프레임 설정과 배치·글자 계산(도메인)
- REQ/AC: REQ-003, REQ-004, REQ-005, AC-006, AC-007. 선행: 없음.
- 대상: `src/domain/frame.ts`(새), `src/domain/film-params.ts`(`frame` 필드, 기본·원본 'none'), `src/domain/recipe.ts`(레시피 일치에서 프레임 제외), `src/domain/index.ts`, `tests/domain/frame.test.ts`(새).
- 검증: checks `domain-tests`, `core-types`, `arch`.

### TASK-002 — 프레임 그리기와 흐린 미리보기(렌더)
- REQ/AC: REQ-006, AC-008. 선행: TASK-001.
- 대상: `src/infrastructure/render/skia-renderer.ts`, `FilmPreview.tsx`, `src/infrastructure/render/frame-style.ts`(새, 흰색·글자색·글꼴 상수), `src/application/export-photo.ts`(저장 크기), `src/presentation/screens/EditorScreen.tsx`의 `PreviewProps`(`blur`), `tests/infrastructure/skia-renderer.test.ts`.
- 검증: checks `infra-tests`, `app-tests`, `types`, `lint`.

### TASK-003 — 이펙트 탭 프레임 선택
- REQ/AC: REQ-003, REQ-006(AC-010의 디자인 케이스), AC-005, AC-010. 선행: TASK-001.
- 대상: `src/presentation/components/ChoiceGroup.tsx`(새), `components/index.ts`, `EditorScreen.tsx`(이펙트 탭, 레시피 선택 때 프레임 유지), `design.config.cjs`·`docs/design-contract.md`·`tests/design/design.fixtures.tsx`(choice-group 케이스), `tests/presentation/screens.test.tsx`.
- 검증: checks `screen-tests`, `design-cases`, `lint`, `types`.

### TASK-004 — 편집 내역 페이지와 3쪽 넘김
- REQ/AC: REQ-001, REQ-002, AC-001, AC-002, AC-003, AC-004. 선행: TASK-001, TASK-002.
- 대상: `src/presentation/screens/EditSummary.tsx`(새), `EditorScreen.tsx`(페이지 3개, 지도 없으면 2개), `tests/presentation/screens.test.tsx`.
- 검증: checks `screen-tests`, `design-cases`, `lint`, `types`.

### TASK-005 — 시뮬레이터 확인과 전체 검사
- REQ/AC: REQ-006, AC-009, AC-010. 선행: TASK-002, TASK-003, TASK-004.
- 절차: iPhone 18 Pro 시뮬레이터에서 사진·편집 내역·지도 쪽과 카메라·와이드 프레임 미리보기, 저장 결과를 캡처해 `docs/verify/`에 두고 직접 연다.
- 검증: checks `verify`, `design-cases`. 캡처 확인은 실행 기록에 적는다.

### TASK-006 — 편집 내역 다이얼 크기·간격 조정과 흐린 배경 미리 그리기
- REQ/AC: REQ-002, AC-003. 선행: TASK-004.
- 근거: 사용자 요청(2026-11-20) "밝기 대비 등의 간격을 좀더 넓히고 사이즈를 1/5 정도 줄여".
- 대상: `src/presentation/screens/EditSummary.tsx`(다이얼·아이콘 원·숫자·눈금 크기 0.8배, 도구 사이 간격 확대), `EditorScreen.tsx`(사용자 "슬라이드시 블러처리된 이미지가 늦게뜬다": 흐린 배경을 밀기 시작할 때부터 그리고 남김).
- 검증: checks `screen-tests`, `design-cases`, `lint`, `types`. 시뮬레이터 캡처는 실행 기록에 적는다.

### TASK-007 — 다이얼 빨간 표시를 이어진 선으로, 짧게 밀어도 넘어가기
- REQ/AC: REQ-001, REQ-002, AC-001, AC-003. 선행: TASK-006.
- 근거: 사용자 요청(2026-11-20) "원의 빨간표시가 작은 원으로 이루져 있다. 작은 원이 아니라 흰색 라인을 자연스럽게 빨간 라인으로 수정해. 어긋나지 않도록", "슬라이드가 좀더 작은 영역에서도 이뤄지도록 수정".
- 대상: `EditSummary.tsx`(점 대신 반원 테두리 두 개를 잘라 돌리는 방식의 이어진 호, 흰 테두리와 같은 지름·두께), `EditorScreen.tsx`(손을 뗄 때 밀린 거리가 폭의 15% 이상이면 그 방향 쪽으로 넘김), `tests/presentation/screens.test.tsx`.
- 검증: checks `screen-tests`, `design-cases`, `lint`, `types`. 시뮬레이터 캡처는 실행 기록에 적는다.

## 검토

- REQ-001~006, AC-001~010이 TASK-001~005에 모두 연결된다. 렌더 픽셀은 시뮬레이터 캡처(TASK-005)로 보고, 자동 검사는 배치 계산(도메인)과 렌더 호출(흉내 낸 Skia)로 본다.
