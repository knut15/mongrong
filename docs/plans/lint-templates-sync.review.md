# 리뷰 — ESLint 템플릿 교체

- 날짜 2026-11-18. 구현한 Claude의 자기 리뷰(독립 리뷰 아님). 기준 [brief](../prd/lint-templates-sync.md).

| AC | 근거 | 판정 |
| --- | --- | --- |
| AC-001 | `tests/architecture/blocking.test.ts`: domain `new Date()`(architecture/core-syntax), `Math.random()`, `fetch` 오류 | 확인 |
| AC-002 | 같은 테스트: 색 literal 오류, 토큰 파일 통과 | 확인 |
| AC-003 | 같은 테스트: `eslint --config eslint.design.mjs`로 `as const` 토큰 파일 파싱 성공 | 확인 |
| AC-004 | `pnpm check`, 전체 테스트(evidence check-all, test-all) | 확인 |

## 리뷰 중 찾아 고친 결함

- 새 `architecture/core-globals` 규칙이 eslint-config-expo가 선언한 전역(`fetch`, `console`)을 놓쳤다. 이 프로젝트의 차단 테스트에서 실패했고, 하네스 템플릿 테스트에는 없던 조건이었다. 템플릿을 고쳐 설정으로 선언된 전역의 참조도 검사하게 했다. 템플릿 테스트(`design-quality/tests/eslint-templates.sh`)에도 같은 조건을 추가했다.

## 확인한 회귀

v1과 editor-repick 기록을 새 제외 정책(v4)으로 sync하고 모든 검사를 다시 실행했다. 세 기록이 동시에 `check --final`을 통과했다.
