# 구현 계획 — 필름 이름을 영문 표현으로

- 기준: [brief](../prd/film-names.md) · 추적: [film-names.tasks.json](film-names.tasks.json) · 2026-11-27 · 브랜치 `feat/film-names`(release에서 분기) · 가벼운 차선

## 태스크

### TASK-001 — 필름 표시 이름 교체
- REQ/AC: REQ-001, AC-001, AC-002. 선행: 없음. 등급 C.
- 대상: `src/domain/preset.ts`(`FILM_PRESETS`의 `name`만), 이름을 기대하는 테스트 `tests/domain/domain.test.ts`, `tests/domain/toy-macro-lens-wide.test.ts`, `tests/presentation/screens.test.tsx`, `tests/presentation/toy-macro-lens-wide.test.tsx`.
- 절차: 테스트 기대 이름을 새 이름으로 → 실패 확인 → 이름 교체 → 검사.
- 검증: checks `verify`(기능 하나짜리라 전체 테스트를 한 번).
