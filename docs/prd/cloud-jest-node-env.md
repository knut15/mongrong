# Brief — 클라우드에서 node 환경 테스트 2개가 실행되지 않는 문제

- 문서 상태: 검토 가능 · 구현 계획 준비도: 준비됨 · 작성일 2026-11-20
- 근거: 사용자 요청(2026-11-20) "응"(클라우드 테스트 실패의 원인을 고치는 1번 방법 선택). Sentry 자동 수정 예약 작업이 MONGRONG-5를 고쳤지만, 클라우드의 `pnpm test:ci`에서 테스트 묶음 2개가 실행 단계에서 실패해 Draft PR을 열지 못했다.
- 현재(확인한 사실):
  - 실패 묶음: `tests/architecture/blocking.test.ts`, `tests/infrastructure/film-shader.test.ts`. 두 파일만 `@jest-environment node`를 쓴다.
  - 오류: `ReferenceError: You are trying to require a file outside of the scope of the test code`. 스택은 `expo/build/winter/winter/runtime.native.ts:46`(`fetch` 지연 설치) → `installGlobal.ts:102`(getValue) → `installGlobal.ts:44`(Proxy.get).
  - 원인: `package.json`의 jest 설정이 모든 테스트에 `jest-expo` 프리셋을 적용한다. node 환경 테스트에도 Expo winter 런타임이 `fetch` 등을 지연 전역으로 설치하고, 테스트 사이에 이 값이 처음 읽히면 Jest가 require를 막는다.
  - 클라우드: Node v22.23.5, `vm.SyntheticModule` 없음, 프록시 환경 변수 있음. 이 Mac: Node v26.13.1에서는 통과한다. 클라우드에서만 실패하는 정확한 계기(무엇이 `fetch`를 읽는지)는 확인하지 못했다.

## 범위
- 포함: node 환경 테스트 2개를 `jest-expo` 프리셋 없이 순수 node 환경에서 돌도록 jest 설정을 나눈다.
- 비범위: 테스트 내용 변경, 다른 테스트의 환경 변경, Expo·Jest 버전 변경.

## 요구사항

### REQ-001 — node 환경 테스트에 Expo 런타임을 넣지 않는다
- `blocking.test.ts`, `film-shader.test.ts`는 `jest-expo` 프리셋 없이 `testEnvironment: node`로 실행된다. 나머지 테스트는 지금처럼 `jest-expo`로 실행된다.
- `pnpm test:ci` 한 번으로 두 묶음이 모두 실행되고, 전체 테스트 수가 줄지 않는다.

## 수용 기준

| ID | 조건 | 기대 결과 | 검증 |
| --- | --- | --- | --- |
| AC-001 | node 프로젝트만 실행 | 두 파일의 테스트 23개 통과. 이 환경에서 `fetch`가 Expo 지연 전역이 아니다 | 명령 + 임시 확인 테스트(커밋 안 함) |
| AC-002 | 전체 실행 | `pnpm check`, `pnpm test:ci` 통과, 테스트 수 228개(앱 205 + node 23, 바꾸기 전과 같음) | 명령 |
| AC-003 | 클라우드(Node 22)에서 이 브랜치로 두 파일 실행 | "Test suite failed to run" 없이 통과 | 진단용 1회 예약 작업 |

## 미결정
- 없음.
