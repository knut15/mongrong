# 구현 계획 — ESLint 템플릿 교체

- 기준: [brief](../prd/lint-templates-sync.md) · 추적: [lint-templates-sync.tasks.json](lint-templates-sync.tasks.json) · 2026-11-18

## 태스크

### TASK-001 — 템플릿 사본 교체와 차단 테스트 보강
- REQ/AC: REQ-001, AC-001, AC-002, AC-003, AC-004. 선행: 없음.
- 대상: `eslint.architecture.mjs`, `eslint.design.mjs`(하네스 템플릿과 같은 내용), `eslint.config.mjs`, `tests/architecture/blocking.test.ts`.
- 완료 조건: 손 합치기 없이 펼쳐 넣은 설정에서 차단 테스트가 통과하고, 디자인 파일 단독 lint가 토큰 파일을 파싱한다.
- 검증: checks `arch-blocking`, `design-cases`, `check-all`, `test-all`.
