# 구현 계획 — 사진 위 하단 정보 띠 프레임

- 기준: [brief](../prd/frame-strip.md) · 추적: [frame-strip.tasks.json](frame-strip.tasks.json) · 2026-11-27 · 브랜치 `feat/frame-strip`(release에서 분기) · 가벼운 차선

## 태스크

### TASK-001 — 정보 띠 프레임
- REQ/AC: REQ-001, AC-001, AC-002, AC-003, AC-004, AC-005. 선행: 없음. 등급 C.
- 대상: `src/domain/frame.ts`(`FrameStyle`에 'strip', `frameLayout`의 `band`, `stripCaption`), `src/infrastructure/render/skia-renderer.ts`(`drawFramed`가 띠·선·글자 그림, `framePlan`), `src/infrastructure/render/FilmPreview.tsx`(`fittedFrame`), `src/infrastructure/render/frame-style.ts`(띠 색·글꼴), `src/presentation/screens/EditorScreen.tsx`(`FRAMES`), 테스트 `tests/domain/frame.test.ts`, `tests/infrastructure/skia-renderer.test.ts`, `tests/presentation/frame-strip.test.tsx`.
- 절차: 실패하는 테스트(AC-001~005) → 구현 → 검사.
- 검증: checks `domain-tests`, `infra-tests`, `presentation-tests`, `verify`.
