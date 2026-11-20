# 실행 기록 — 클라우드에서 node 환경 테스트 2개가 실행되지 않는 문제

근거 원본: [cloud-jest-node-env.execution.json](cloud-jest-node-env.execution.json)

## TASK-001 — jest 설정을 app·node 프로젝트로 나누기

- 변경: `package.json`의 jest를 `app`(jest-expo)·`node`(testEnvironment node, babel-preset-expo 변환) 두 프로젝트로 나눴다.
- AC-001: evidence #4 `node-project` PASS(23개). 임시 테스트(커밋 안 함)로 node 프로젝트에서 `fetch`가 Expo 지연 전역이 아니고 `__ExpoImportMetaRegistry`가 없음을 확인했다.
- AC-002: evidence #5 `check-all`, #6 `test-all` PASS(228개, 바꾸기 전과 같음). 처음 기준을 229개로 잘못 적어 #3이 실패했고, brief를 고쳐 재검증·sync했다.
- AC-003: 진단용 1회 예약 작업(2026-11-20 08:00 UTC, Node v22.23.5)에서 이 브랜치(2afecb8)로 node 프로젝트 23개 통과, `pnpm test:ci` 19개 묶음·228개 통과. 수정 전 release에서는 두 묶음이 "Test suite failed to run"이었다.
