# Brief — 프로젝트 개발 도구 설정

- 문서 상태: 검토 가능 · 구현 계획 준비도: 준비됨 · 작성일 2026-11-20
- 근거: 사용자 결정(2026-11-20 product-workflow 도구 인터뷰): ponytail 사용, TypeScript any 차단, CI GitHub Actions, 커밋 메시지 규칙 강제.
- 현재(코드 확인): tsconfig는 이미 `strict: true`. 테스트 2곳(`tests/design/design-states.test.tsx`, `design.fixtures.tsx`)이 `any`를 썼다. CI·커밋 훅·ponytail은 없었다.

## 범위
- 포함: ponytail 프로젝트 범위 설치, any 차단 lint 규칙과 기존 any 정리, `verify` 스크립트와 `.github/workflows/verify.yml`, `.githooks/commit-msg`와 `prepare` 스크립트, 프로젝트 `CLAUDE.md` 기록.
- 비범위: push, 원격 CI 실행 확인, 브랜치 보호 필수 check 지정(외부 동작이라 따로 확인).

## 요구사항

### REQ-001 — 정한 도구가 실제로 동작한다
- `any`를 쓰면 `pnpm lint`가 오류로 실패한다. 기존 코드에는 `any`가 없다.
- 규칙에 맞지 않는 커밋 메시지는 훅이 거부하고, 맞는 메시지는 통과한다.
- `pnpm verify`가 아키텍처·lint·타입·전체 테스트를 실행한다. CI 워크플로는 이 명령을 쓴다.

## 수용 기준

| ID | 조건 | 기대 결과 | 검증 |
| --- | --- | --- | --- |
| AC-001 | `any`를 쓴 TS 코드를 lint | `no-any/no-explicit-any` 오류 | 명령 |
| AC-002 | 커밋 메시지 `update code` / `feat: 로그인 기능 추가` | 앞은 거부(1), 뒤는 통과(0) | 명령 |
| AC-003 | `pnpm verify` | 228개 테스트 포함 전체 통과 | 명령 |

## 미결정
- 없음. CI 원격 실행과 필수 check 지정은 사용자 확인 뒤 한다.
