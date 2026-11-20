# 구현 계획 — 클라우드에서 node 환경 테스트 2개가 실행되지 않는 문제

- 기준: [brief](../prd/cloud-jest-node-env.md) · 추적: [cloud-jest-node-env.tasks.json](cloud-jest-node-env.tasks.json) · 2026-11-20 · 작업 브랜치 `fix/cloud-jest-winter`(release에서 분기)

## 기술 방향

- `package.json`의 `jest`를 `projects` 두 개로 나눈다.
  - `app`: 지금 설정(`preset: jest-expo`, `roots: tests`)에서 node 테스트 2개를 `testPathIgnorePatterns`로 뺀다.
  - `node`: `testEnvironment: node`, `testMatch`로 두 파일만, 변환은 `babel-jest` + `babel-preset-expo`(저장소에 babel 설정 파일이 없어 직접 지정).
- 두 파일의 `@jest-environment node` 주석은 그대로 둔다.

## 태스크

### TASK-001 — jest 설정을 app·node 프로젝트로 나누기
- REQ/AC: REQ-001, AC-001, AC-002, AC-003. 선행: 없음.
- 대상: `package.json`.
- 검증: checks `node-project`, `check-all`, `test-all`. Expo 전역 미설치 확인(AC-001 일부)은 임시 테스트로, 클라우드 확인(AC-003)은 진단용 예약 작업으로 하고 실행 기록에 적는다.

## 검토

- REQ-001은 AC-001~003과 TASK-001에 연결된다. 클라우드에서 통과하면 Sentry 자동 수정 예약 작업이 `pnpm test:ci`를 통과시킬 수 있다.
