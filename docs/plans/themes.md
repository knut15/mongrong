# 구현 계획 — 색 테마 선택

- 기준: [brief](../prd/themes.md) · 추적: [themes.tasks.json](themes.tasks.json) · 2026-11-18

## 기술 방향

- presentation/theme: `palettes.ts`(테마 6개, 같은 키의 색 묶음: bg·surface·surfaceRaised·border·text·textMuted·accent(선)·accentText(글자)·accentFill(버튼)·onAccent·danger·scrim·divider), `ThemeProvider`·`useTheme()`·`useThemedStyles(make)`(색이 바뀔 때만 StyleSheet를 다시 만듦). Context 기본값은 몽롱이라 Provider 없이도(테스트·디자인 케이스) 지금 모습 그대로다. `tokens.ts`의 `color`는 몽롱 팔레트를 가리킨다.
- 컴포넌트·화면은 `color.X` 대신 `useTheme()`/`useThemedStyles`를 쓴다(색만 바뀌고 동작은 같다).
- application: `ThemeStore` 포트(load/save 문자열)와 `loadThemeId`·`saveThemeId` 유스케이스(실패는 ErrorReporter 보고 후 null). 어떤 id가 유효한지는 presentation의 팔레트 목록이 판단한다.
- infrastructure: `expo-file-system`(이미 설치)으로 문서 폴더의 `theme.json`에 저장하는 어댑터. 새 네이티브 패키지 없음.
- 화면: 첫 화면 위 `IconButton`(paintpalette) → `src/app/theme.tsx`의 `ThemeScreen`. 루트 `_layout.tsx`가 저장된 테마를 읽어 Provider에 넣고, 상태 막대 style을 테마의 밝기로 정한다.

## 태스크

### TASK-001 — 팔레트 6개와 테마 적용 구조
- REQ/AC: REQ-001, AC-001, AC-002. 선행: 없음.
- 대상: `src/presentation/theme/*`, `src/presentation/components/*`, `src/presentation/screens/*`, `tests/presentation/themes.test.ts`, `docs/design-contract.md`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-002 — 선택 저장과 불러오기
- REQ/AC: REQ-003, AC-005, AC-006. 선행: 없음.
- 대상: `src/application/{ports,theme-preference,index}.ts`, `src/infrastructure/device/theme-store.ts`, `src/bootstrap/container.ts`, `tests/application/*`, `tests/infrastructure/theme-store.test.ts`.
- 검증: checks `unit-app`, `unit-store`, `types`, `arch`.

### TASK-003 — 테마 화면과 첫 화면 버튼, 루트 적용
- REQ/AC: REQ-002, AC-003, AC-004. 선행: TASK-001, TASK-002.
- 대상: `src/presentation/screens/{ThemeScreen,HomeScreen}.tsx`, `src/app/{_layout,index,theme}.tsx`, `tests/presentation/screens.test.tsx`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-004 — 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, REQ-003, AC-007. 선행: TASK-003.
- 절차: 테마 화면 캡처, 6개 테마 각각 편집 화면 캡처, 앱 종료 후 다시 열어 유지 확인(`docs/verify/G*-*.png`). 캡처는 필수 검사 전에 저장한다.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 3개가 AC-001~007과 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
