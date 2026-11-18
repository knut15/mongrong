# Brief — ESLint 템플릿 교체(규칙 덮어쓰기 결함 수정)

- 문서 상태: 검토 가능 · 구현 계획 준비도: 준비됨 · 작성일 2026-11-18
- 근거: 사용자 요청 "결함 수정"(2026-11-18). clean-architecture·design-quality 템플릿이 ESLint 공용 규칙(`no-restricted-syntax`, `no-restricted-imports`)을 같이 써서, 합치면 뒤 설정이 앞 설정을 덮어썼다. 이 저장소는 `eslint.config.mjs`에서 선택자를 손으로 합쳐 우회하고 있었다. 하네스 템플릿을 로컬 플러그인 규칙으로 고쳤으므로 이 저장소의 사본도 바꾼다.

## 범위
- 포함: 프로젝트 사본 `eslint.architecture.mjs`, `eslint.design.mjs`를 새 템플릿으로 교체한다. `eslint.config.mjs`의 손 합치기를 없앤다. 차단 테스트가 새 규칙 이름도 확인하게 한다.
- 비범위: 앱 동작 변경, 규칙 추가·완화.

### REQ-001 — 같은 검사를 덮어쓰기 없이 유지
- 아키텍처 검사(계산된 import, domain의 `new Date()`·`Date.now()`·`Math.random()`·호스트 전역)와 디자인 검사(토큰 literal, 제한 import)가 모두 계속 오류를 낸다.
- 편집 훅이 `eslint.design.mjs` 하나로 토큰 파일을 lint해도 파싱 오류가 없다.

| ID | 조건 | 기대 결과 | 검증 |
| --- | --- | --- | --- |
| AC-001 | domain에 `new Date()`, `Math.random()` | ESLint 오류 | `tests/architecture/blocking.test.ts` |
| AC-002 | presentation에 색 literal / 토큰 파일 | literal은 오류, 토큰 파일은 통과 | 같은 테스트 |
| AC-003 | `eslint --config eslint.design.mjs`로 토큰 파일 lint | 오류 없음 | 같은 테스트 |
| AC-004 | 저장소 전체 | `pnpm check`와 전체 테스트 통과 | 명령 |
