# 구현 계획 — 프로젝트 개발 도구 설정

- 기준: [brief](../prd/project-tooling.md) · 추적: [project-tooling.tasks.json](project-tooling.tasks.json) · 2026-11-20 · 브랜치 `chore/project-tooling`(release에서 분기)

## 태스크

### TASK-001 — any 차단·커밋 훅·CI·ponytail 설정
- REQ/AC: REQ-001, AC-001, AC-002, AC-003. 선행: 없음.
- 대상: `eslint.no-any.mjs`, `eslint.config.mjs`, 테스트 2곳의 any, `tests/architecture/blocking.test.ts`(fixture가 복사하는 설정 파일 목록에 `eslint.no-any.mjs` 추가), `package.json`(`prepare`, `verify`), `.githooks/commit-msg`, `.github/workflows/verify.yml`, `.claude/settings.json`, `CLAUDE.md`.
- 검증: checks `no-any`, `commit-msg`, `verify`.
