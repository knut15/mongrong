# Brief — Sentry 실제 연결

- 문서 상태: 검토 가능 · 구현 계획 준비도: 준비됨 · 작성일 2026-11-20
- 근거: 사용자 요청(2026-11-20) "sentry 셋팅해". 사용자가 Sentry 프로젝트(조직 `curvez`, 프로젝트 `mongrong`)를 만들고 DSN을 줬다.
- 현재(코드 확인): 에러 보고 코드·개인정보 정리·소스맵 업로드 단계는 mongrong-v1 TASK-005에서 끝났다. DSN이 없어 Sentry가 꺼져 있었고 mongrong-v1의 실제 도착 확인은 미검증이었다.

## 범위
- 포함: `.env.local`(gitignore)에 DSN·조직·프로젝트 설정, Release 빌드에서 시험 에러 도착 확인, 시험 코드 제거.
- 비범위: Sentry wizard 실행(기존 설정을 덮어씀), 알림 규칙, 이슈 resolve.
- 진행 중 발견(2026-11-20): 사용자가 인증 토큰을 `.env.local`에 넣어 소스맵·디버그 심볼이 올라갔다. 그런데 도착한 이벤트(MONGRONG-1)의 스택 프레임 파일 이름이 모두 `[filtered]`, 줄이 1이었다. 정리 함수가 `filename` 키를 개인정보로 보고 지워서 Sentry가 소스맵을 붙이지 못한다.

## 요구사항

### REQ-001 — 앱의 에러가 Sentry에 도착
- DSN은 `.env.local`의 `EXPO_PUBLIC_SENTRY_DSN`에만 두고 커밋하지 않는다.
- Release 빌드에서 보낸 시험 에러가 `mongrong` 프로젝트에 도착한다. 확인 뒤 시험 코드는 지운다.

### REQ-002 — 원본 파일·줄로 읽히는 스택
- 정리 함수는 스택 프레임의 `filename`(앱 번들 경로)을 지우지 않는다. 프레임 밖의 `filename`·`fileName` 키(사진 파일 이름)는 지금처럼 지운다. 프레임 값 안의 사진 주소·기기 경로는 지금처럼 지운다.
- 도착한 이벤트의 앱 프레임이 원본 `.ts`/`.tsx` 파일과 줄로 보인다.

## 수용 기준

| ID | 조건 | 기대 결과 | 검증 |
| --- | --- | --- | --- |
| AC-001 | 시뮬레이터 Release 빌드 실행 | "MONGRONG Sentry 연결 시험" 에러가 Sentry 프로젝트에 보인다 | 사용자의 Sentry 화면 확인 |
| AC-003 | 스택 프레임 `filename: 'app:///main.jsbundle'`, 프레임 밖 `fileName: 'IMG_0001.JPG'` | 프레임 파일 이름은 남고 사진 파일 이름은 지워짐 | 단위 테스트 |
| AC-004 | 수정 뒤 Release 빌드의 시험 에러 | 앱 프레임이 `src/infrastructure/sentry/init.ts` 줄로 보임 | `sentry_issues.py event` |
| AC-002 | 확인 뒤 최종 코드 | 시험 코드 없음, DSN이 저장소에 없음, Sentry 정적 검사·전체 검사·전체 테스트 통과 | 명령 |
