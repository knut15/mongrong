# 구현 계획 — Sentry 실제 연결

- 기준: [brief](../prd/sentry-connect.md) · 추적: [sentry-connect.tasks.json](sentry-connect.tasks.json) · 2026-11-20

## 기술 방향

- `.env.local`에 DSN·`SENTRY_ORG`·`SENTRY_PROJECT`를 넣는다(커밋 안 함). Expo CLI가 번들할 때 `EXPO_PUBLIC_*`를 넣는다.
- `src/infrastructure/sentry/init.ts`에서 `Sentry.init` 직후 시험 에러를 한 번 보내는 임시 코드를 넣고, 시뮬레이터에 Release 빌드(`SENTRY_DISABLE_AUTO_UPLOAD=true`, 토큰 없음)로 실행한다. 도착을 확인하면 임시 코드를 지운다.

## 태스크

### TASK-001 — 시험 에러 도착 확인과 시험 코드 제거
- REQ/AC: REQ-001, AC-001, AC-002. 선행: TASK-002.
- 대상: `src/infrastructure/sentry/init.ts`(임시), `.env.local`(커밋 안 함).
- 절차: 임시 코드 → Release 빌드 실행 → 사용자가 Sentry 화면에서 도착 확인 → 임시 코드 제거 → 검사.
- 검증: checks `unit-sentry`, `sentry-guard`, `no-dsn`, `check-all`, `test-all`. 도착은 사용자 확인으로 실행 기록에 적는다.

### TASK-002 — 스택 프레임 파일 이름을 지우지 않기
- REQ/AC: REQ-002, AC-003, AC-004. 선행: 없음. TASK-001은 이 태스크 뒤에 시험 코드를 지운다.
- 원인: `src/infrastructure/sentry/scrub.ts`의 `SENSITIVE_KEY`에 `filename`이 있어 스택 프레임까지 `[filtered]`가 된다.
- 변경: 키 필터를 적용할 때 스택 프레임(`lineno`·`colno`·`in_app`이 있는 객체)의 `filename`·`abs_path`는 키로 지우지 않고 값만 정리한다. `tests/infrastructure/sentry.test.ts`에 회귀 테스트(고치기 전 실패 확인).
- 검증: checks `unit-sentry`, `sentry-guard`, `types`. 수정 빌드에서 이벤트 프레임 확인(AC-004)은 실행 기록에 적는다.

## 검토

- REQ-001은 AC-001·002와 TASK-001, REQ-002는 AC-003·004와 TASK-002에 연결된다.
