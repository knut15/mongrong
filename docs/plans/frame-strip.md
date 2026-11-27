# 구현 계획 — 사진 위 하단 정보 띠 프레임

- 기준: [brief](../prd/frame-strip.md) · 추적: [frame-strip.tasks.json](frame-strip.tasks.json) · 2026-11-27 · 브랜치 `feat/frame-strip`(release에서 분기) · 가벼운 차선

## 태스크

### TASK-001 — 정보 띠 프레임
- REQ/AC: REQ-001, AC-001, AC-002, AC-003, AC-004, AC-005. 선행: 없음. 등급 C.
- 대상: `src/domain/frame.ts`(`FrameStyle`에 'strip', `frameLayout`의 `band`, `stripCaption`), `src/infrastructure/render/skia-renderer.ts`(`drawFramed`가 띠·선·글자 그림, `framePlan`), `src/infrastructure/render/FilmPreview.tsx`(`fittedFrame`), `src/infrastructure/render/frame-style.ts`(띠 색·글꼴), `src/presentation/screens/EditorScreen.tsx`(`FRAMES`), 테스트 `tests/domain/frame.test.ts`, `tests/infrastructure/skia-renderer.test.ts`, `tests/presentation/frame-strip.test.tsx`.
- 절차: 실패하는 테스트(AC-001~005) → 구현 → 검사.
- 검증: checks `domain-tests`, `infra-tests`, `presentation-tests`.

### TASK-002 — 와이드 배경색 선택
- REQ/AC: REQ-002, AC-006, AC-007, AC-008. 선행: TASK-001(같은 파일을 고친다). 등급 C.
- 대상: `src/domain/film-params.ts`(`EditSettings.wideBackground`, 기본·원본 설정 'white'), `src/domain/recipe.ts`(`KeptSettings`·`applyRecipe`가 유지), `src/infrastructure/render/skia-renderer.ts`·`frame-style.ts`(와이드일 때만 배경색), `src/presentation/screens/EditorScreen.tsx`(와이드일 때 "배경" 선택지), 테스트 `tests/domain/frame.test.ts`, `tests/infrastructure/skia-renderer.test.ts`, `tests/presentation/frame-strip.test.tsx`.
- 절차: 실패하는 테스트(AC-006~008) → 구현 → 검사.
- 검증: checks `domain-tests`, `infra-tests`, `presentation-tests`.

### TASK-003 — 와이드 조작 한 줄 배치와 원형 배경 버튼
- REQ/AC: REQ-003, AC-009. 선행: TASK-002. 등급 C. 변경 종류 ui.
- 대상: 새 컴포넌트 `src/presentation/components/ColorSwatch.tsx`(+ `index.ts` 공개), 원 색 토큰 `src/presentation/theme/tokens.ts`(테마와 상관없는 프레임 결과 색), `src/presentation/screens/EditorScreen.tsx`(와이드일 때 눈금 카드와 버튼 한 줄, ChoiceGroup "배경" 제거), `tests/presentation/frame-strip.test.tsx`(AC-007·009), 디자인 케이스가 새 컴포넌트를 요구하면 `design.config.cjs`·`design-cases.cjs`·`tests/design/design.fixtures.tsx`, 컴포넌트 목록 `docs/design-contract.md`.
- 검증: checks `presentation-tests`, `verify`(기능 마지막 태스크라 전체 테스트를 여기서 한 번).
