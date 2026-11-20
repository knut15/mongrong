# 실행 기록 — Sentry 실제 연결

근거 원본: [sentry-connect.execution.json](sentry-connect.execution.json)

## TASK-002 — 스택 프레임 파일 이름을 지우지 않기
- 발견: 첫 시험 이벤트(MONGRONG-1)의 프레임 파일 이름이 모두 `[filtered]`, 줄 1. 소스맵 번들 1개·dSYM 20개는 올라가 있었다. 원인은 `scrub.ts`의 `SENSITIVE_KEY`가 `filename` 키를 지운 것.
- 수정: 스택 프레임(`lineno`·`colno`·`in_app`이 있는 객체)의 `filename`·`abs_path`는 키로 지우지 않는다. 값 안의 사진·기기 경로 정리는 그대로.
- 회귀 테스트: 고치기 전 1개 실패 확인, 고친 뒤 9개 통과.
- 실제 확인(AC-004): 수정 Release 빌드(시뮬레이터)의 이벤트 MONGRONG-2 프레임이 `src/infrastructure/sentry/init.ts:29`(시험 에러 줄), `src/bootstrap/container.ts:13`, `src/app/_layout.tsx:4`로 보였다. 첫 이벤트와 프레임이 달라 이슈가 둘로 나뉘었다.

## TASK-001 — 시험 에러 도착 확인과 시험 코드 제거
- 도착(AC-001): 2026-11-20 10:52 시뮬레이터 Release 빌드 → MONGRONG-1 도착(`sentry_issues.py`로 확인). DSN은 `.env.local`에만 있다.
- 시험 코드(`init.ts`의 `captureException` 한 줄)는 커밋하지 않고 지운다.
- iOS 시뮬레이터만 확인했다. 실제 아이폰 이벤트와 Android는 미확인.
