# 구현 계획 — 무료 버전 출시 구성

- 기준: [brief](../prd/free-v1.md) · 추적: [free-v1.tasks.json](free-v1.tasks.json) · 2026-11-27 · 브랜치 `feat/free-v1`(release + frame-strip + film-names + crash-report-toggle) · 가벼운 차선

## 설계
- `src/domain/edition.ts`: `type Edition = { hiddenPresets: readonly PresetId[]; hiddenFrames: readonly FrameStyle[] }`, `FULL_EDITION`(빈 목록), `FREE_EDITION`(toy 3개, wide·strip). `src/domain/index.ts`로 공개.
- `EditorScreen`에 선택 prop `edition?: Edition`(기본 `FULL_EDITION` — 기존 테스트가 그대로 전체 기능을 본다). 필름 목록·개수·"새" 표시와 `FRAMES`를 edition으로 거른다. 편집 요약(`EditSummary`)에 넘기는 frames 이름도 같은 목록을 쓴다.
- `src/app/edit.tsx`가 `edition={FREE_EDITION}`을 넘긴다.
- 프레임 라벨을 바꾸고, 라벨을 기대하는 테스트·디자인 픽스처를 새 이름으로 고친다.

## 태스크

### TASK-001 — 무료 구성과 프레임 이름
- REQ/AC: REQ-001, REQ-002, AC-001, AC-002, AC-003, AC-004. 선행: 없음. 등급 C.
- 대상: `src/domain/edition.ts`, `src/domain/index.ts`, `src/presentation/screens/EditorScreen.tsx`, `src/app/edit.tsx`, 테스트 `tests/presentation/free-v1.test.tsx`, 라벨을 기대하는 `tests/presentation/screens.test.tsx`·`frame-strip.test.tsx`·`toy-macro-lens-wide.test.tsx`·`tab-polish.test.tsx`, `tests/design/design.fixtures.tsx`.
- 절차: 실패하는 테스트(AC-001~003) → 구현 → 검사.
- 검증: checks `domain-tests`, `presentation-tests`, `verify`(기능 마지막이라 전체 테스트 한 번).
