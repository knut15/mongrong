# 구현 계획 — 오류 보고 끄기 스위치

- 기준: [brief](../prd/crash-report-toggle.md) · 추적: [crash-report-toggle.tasks.json](crash-report-toggle.tasks.json) · 2026-11-27 · 브랜치 `feat/crash-report-toggle`(release에서 분기) · 가벼운 차선

## 설계
- 저장: 테마와 같은 방식. 포트 `ReportingPreferenceStore`(`load(): Promise<boolean | null>`, `save(enabled)`)를 `src/application/ports.ts`에 두고, 유스케이스 `loadReportingEnabled`(없음·실패 → true, 실패는 보고)·`saveReportingEnabled`(실패는 보고, false 반환)를 `src/application/reporting-preference.ts`에 둔다. 구현은 `src/infrastructure/device/reporting-store.ts`의 `FileReportingStore`(문서 폴더 `reporting.json`, 파일은 읽고 쓸 때만 연다 — `theme-store.ts` 주석의 이유).
- Sentry: `src/infrastructure/sentry/init.ts`에 모듈 상태 `enabled`를 두고 `beforeSend`·`beforeSendTransaction`이 꺼져 있으면 null을 돌려준다. 시작은 저장값을 읽은 뒤로 미룬다: `setReporting(env, enabled)`가 flag를 바꾸고, 켜짐인데 아직 init하지 않았으면 그때 `Sentry.init`을 한 번 부른다. 끔으로 시작하면 init하지 않으므로 이전 실행의 네이티브 충돌 보고도 나가지 않는다. 보고기(`SentryErrorReporter`)는 init 전에도 만들 수 있다(init 전 captureException은 버려진다).
- 조립: `src/bootstrap/container.ts`는 모듈을 불러올 때 init하지 않고 보고기만 만든다. `container.reporting`에 `load()`·`set(enabled)`(즉시 적용 + 저장)를 둔다. `src/app/_layout.tsx`가 테마와 함께 저장값을 읽어 적용한 뒤 그린다.
- 화면: `ThemeScreen`이 제목 "설정", 테마 목록 아래 기존 `Toggle`("오류 보고 보내기")과 설명 한 줄을 그린다. 상태는 경로 파일 `src/app/theme.tsx`가 `container.reporting`으로 들고 있다. 홈의 테마 버튼 이름을 "설정"으로(아이콘은 설정 모양).

## 태스크

### TASK-001 — 선택 저장과 Sentry 적용
- REQ/AC: REQ-001, AC-001, AC-002, AC-003, AC-004. 선행: 없음. 등급 C.
- 대상: `src/application/ports.ts`, `src/application/reporting-preference.ts`, `src/application/index.ts`, `src/infrastructure/sentry/init.ts`, `src/infrastructure/device/reporting-store.ts`, `src/infrastructure/index.ts`, `src/bootstrap/container.ts`, `src/app/_layout.tsx`, 테스트 `tests/application/reporting-preference.test.ts`, `tests/application/fakes.ts`, `tests/infrastructure/sentry.test.ts`, `tests/infrastructure/reporting-store.test.ts`.
- 절차: 실패하는 테스트 → 구현 → 검사.
- 검증: checks `application-tests`, `infra-tests`.

### TASK-002 — 설정 화면 스위치
- REQ/AC: REQ-002, AC-005, AC-006. 선행: TASK-001. 등급 C. 변경 종류 ui.
- 대상: `src/presentation/screens/ThemeScreen.tsx`, `src/presentation/screens/HomeScreen.tsx`, `src/app/theme.tsx`, `tests/presentation/screens.test.tsx`, 디자인 케이스가 요구하면 `design.config.cjs`·`tests/design/design.fixtures.tsx`.
- 검증: checks `presentation-tests`, `verify`(기능 마지막 태스크라 전체 테스트를 여기서 한 번).
