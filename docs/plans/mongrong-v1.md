# 구현 계획 — MONGRONG v1

- 기준 PRD: [docs/prd/mongrong-v1.md](../prd/mongrong-v1.md) (sha256은 `mongrong-v1.tasks.json`에 기록)
- 작업 추적 명세: [mongrong-v1.tasks.json](mongrong-v1.tasks.json)
- 계획 상태: 구현 준비 (구조 검증·내용 검토 결과는 6절)
- 검토·갱신일: 2026-11-18
- 저장소 기준: `~/workspace/mongrong`, git `main` 커밋 없음. PRD 외 파일 없음
- 범위: PRD REQ-001~REQ-009, AC-001~AC-020 전부. 제외 ID 없음(PRD 3절 비범위는 ID가 없다)

## 1. 현재 상태와 기술 방향

저장소는 비어 있다. 확정 제약은 PRD의 가정 A-1(Expo SDK 58, Skia, pnpm)과 D-1(이름 MONGRONG)이다. 같은 사용자의 `~/workspace/diary`에서 확인한 설정을 재사용한다: pnpm 11은 `pnpm-workspace.yaml`의 `nodeLinker: hoisted`, `allowBuilds`로 `@sentry/cli` 설치 스크립트 차단, jest preset `jest-expo`, ESLint `eslint-config-expo/flat`, tsconfig `expo/tsconfig.base` + `@/*` 경로.

**계층(clean-architecture 기본 관례, `architecture.config.cjs`로 강제)**

| 계층 | 경로 | 내용 |
| --- | --- | --- |
| domain | `src/domain` | 필름 프리셋, 강도 적용 값 계산, 그레인 시드, 날짜 각인 문자열, 저장 크기 정책 |
| application | `src/application` | 포트(PhotoPicker, PhotoRenderer, PhotoLibrary, Sharer, ErrorReporter, Clock)와 유스케이스(사진 고르기, 저장·공유) |
| infrastructure | `src/infrastructure` | expo-image-picker, expo-media-library, expo-sharing, expo-file-system, Skia 렌더러, Sentry 어댑터 |
| presentation | `src/presentation` | 화면, 공통 컴포넌트, 디자인 토큰 |
| bootstrap | `src/bootstrap`, `src/app` | 구현 조립, Sentry 초기화, expo-router 경로 파일(얇은 진입점) |

adapters 계층은 만들지 않는다(변환할 외부 DTO가 infrastructure 안에서 끝난다). 경로 파일 `src/app/*`는 화면을 조립하는 진입점이라 bootstrap에 매핑한다.

**필터 렌더링(제안)**: 하나의 SkSL 셰이더가 색 보정(노출·대비·채도·색온도·색조·섀도/하이라이트 색 분리·비네팅), 그레인(시드 고정 해시 노이즈), 빛샘(가장자리 방사형 그라데이션)을 처리한다. 날짜 각인은 Skia 텍스트로 그 위에 그린다. 미리보기는 Skia `Canvas`, 저장은 오프스크린 surface → JPEG 인코딩 → 캐시 파일 → 보관함/공유. 셰이더는 jest에서 `canvaskit-wasm`(react-native-skia 웹 의존성)으로 같은 SkSL을 실제 컴파일·렌더해 픽셀을 검사한다.

**디자인(design-quality)**: 디자인 계약이 없으므로 `docs/design-contract.md`, `design.config.cjs`, 토큰 파일을 새로 만든다. 어두운 필름 카메라 느낌은 제안이며 사용자 확정 취향이 아니다. 시각 확인은 iPhone 18 Pro 시뮬레이터(`DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`, Xcode 27.2 확인함) 캡처다.

**도구 도입**: 새 저장소라 기존 설정과 충돌이 없다. dependency-cruiser, eslint 설계 규칙, jest 디자인 케이스, canvaskit 셰이더 테스트를 처음부터 넣는다. 사용자가 새 프로젝트 전체를 요청했으므로 이 범위로 진행한다.

## 2. 요구사항 추적

| PRD | 담당 태스크 | 판정 방법 | 상태 |
| --- | --- | --- | --- |
| REQ-001 / AC-001~003 | TASK-004(결과 분류), TASK-007(화면) | 유스케이스·화면 테스트, 시뮬레이터 | 미실행 |
| REQ-002 / AC-004, AC-005 | TASK-002(프리셋), TASK-003(셰이더), TASK-007 | 단위·화면 테스트, 캡처 | 미실행 |
| REQ-003 / AC-006, AC-007 | TASK-002, TASK-003(AC-006 픽셀), TASK-007(AC-007 유지) | 단위·셰이더·화면 테스트 | 미실행 |
| REQ-004·005 / AC-008, AC-009 | TASK-002(시드), TASK-003(픽셀), TASK-007(토글) | 셰이더·화면 테스트, 캡처 | 미실행 |
| REQ-006 / AC-010, AC-011 | TASK-002(문자열·날짜 출처), TASK-003(그리기) | 단위 테스트, 캡처 | 미실행 |
| REQ-007 / AC-012~015 | TASK-002(AC-013 크기), TASK-004, TASK-007 | 유스케이스·화면 테스트, 시뮬레이터 보관함 | 미실행 |
| REQ-008 / AC-016 | TASK-004, TASK-007 | 유스케이스 테스트, 시뮬레이터 | 미실행 |
| REQ-009 / AC-017~019 | TASK-004(AC-017), TASK-005(AC-018, AC-019) | 유스케이스·정리 함수·초기화 테스트, Sentry 정적 검사 | 미실행 |
| REQ-009 / AC-020 | TASK-008 | 실제 Sentry 도착 확인. DSN 없으면 미검증 | 사용자 DSN 필요(비차단) |

## 3. 실행 순서

| 순서 | 태스크 | 선행 | 산출물 | 공유 자원 |
| --- | --- | --- | --- | --- |
| 1 | TASK-001 | 없음 | 스캐폴드, 검사 명령 | package.json, lockfile |
| 2 | TASK-002 | TASK-001 | `src/domain` | — |
| 3 | TASK-004 | TASK-002 | 포트·유스케이스 | — |
| 4 | TASK-003, TASK-005 | TASK-004 (TASK-003은 TASK-002도) | 셰이더 렌더러 / Sentry 연결 | 둘 다 package.json을 고치므로 순서대로 한다 |
| 5 | TASK-006 | TASK-001 | 디자인 계약·공통 컴포넌트 | — |
| 6 | TASK-007 | TASK-003, TASK-004, TASK-005, TASK-006 | 화면·조립 | — |
| 7 | TASK-008 | TASK-007 | 시뮬레이터 확인, 실행 기록 | iOS 시뮬레이터 |

## 4. 태스크 상세

### TASK-001 — Expo 앱 스캐폴드와 검사 명령

- 목적: REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009 전체의 기반. AC 없음(기반 작업).
- 선행: 없음.
- 대상: 새 파일 `package.json`, `pnpm-workspace.yaml`, `app.json`, `tsconfig.json`, `tsconfig.core.json`, `eslint.config.js`, `architecture.config.cjs`, `.dependency-cruiser.cjs`, `scripts/check-architecture.mjs`, `src/app/_layout.tsx`, `src/app/index.tsx`, `tests/architecture/blocking.test.ts`, `.gitignore`.
- 구현: `create-expo-app`(SDK 58 기본 템플릿)으로 만들고 예제 화면·컴포넌트를 지운다. diary와 같은 pnpm 설정, expo-router, `@/*` 경로를 둔다. clean-architecture 템플릿을 복사해 1절 계층에 맞춘다. 스크립트 `arch:check`, `lint`, `typecheck`, `typecheck:core`, `test:ci`(jest --ci), `check`(앞 넷)를 만든다.
- 완료 조건: 네 검사가 통과하고, 차단 테스트에서 domain→infrastructure import·domain의 `react-native` import는 `check-architecture.mjs`가, domain의 `Date.now()`는 ESLint가 실제로 실패시킨다.
- 검증: checks `arch`, `lint`, `types`, `types-core`, `arch-blocking`(jest가 임시 폴더 fixture로 `check-architecture.mjs`와 ESLint의 nonzero를 확인. fixture는 작업 공간 밖에 만들어 실행 중 해시가 바뀌지 않게 한다).
- 실패 시: 설정 원인을 고치고 실패 검사부터 재실행. 규칙을 끄지 않는다.

### TASK-002 — 필름 도메인 규칙

- 목적: REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007의 순수 규칙. AC-007(강도 50 중간값), AC-009(시드 고정), AC-010, AC-011, AC-013.
- 선행: TASK-001.
- 대상: `src/domain/{preset,film-params,date-stamp,export-size,index}.ts`, `tests/domain/*.test.ts`.
- 계약: `FilmPreset`(id, 이름, 색 보정 값), `FILM_PRESETS`(6개, PRD A-3 이름), `effectiveParams(preset, intensity)`(0이면 항등 값, 선형 보간), `grainSeed(photoId)`, `formatDateStamp(date)` → `'YY MM DD`, `stampDate(exifDate, today)`, `exportSize(w, h, maxEdge=4096)`.
- 완료 조건: 강도 0 → 항등 값, 50 → 중간값, 100 → 프리셋 값. EXIF `2024:03:05 10:00:00` → `'24 03 05`, EXIF 없음 → 주입한 오늘. 6000×4000 → 4096×2731, 4096 이하는 그대로.
- 검증: checks `unit-domain`, `types-core`, `arch`.

### TASK-003 — Skia 필름 셰이더와 렌더러

- 목적: REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007 화면 결과. AC-005(값→셰이더), AC-006, AC-008, AC-009, AC-010(그리기), AC-013(출력 크기).
- 선행: TASK-002, TASK-004(`PhotoRenderer` 포트).
- 대상: `src/infrastructure/render/{film-shader.ts,uniforms.ts,skia-renderer.ts}`, `tests/infrastructure/film-shader.test.ts`(canvaskit-wasm, node 환경).
- 계약: `filmShaderSource`(SkSL), `toUniforms(params, effects, seed, size)`, `SkiaPhotoRenderer`가 TASK-004의 `PhotoRenderer` 포트를 구현해 결과 JPEG 파일 URI와 크기를 돌려준다.
- 완료 조건: canvaskit으로 같은 SkSL을 컴파일·렌더했을 때 강도 0·효과 끔이면 입력과 픽셀 차 ≤1/255, 그레인 켬은 픽셀이 달라지고 같은 시드 두 번은 같음, 빛샘 켬은 가장자리 붉은 성분 증가, 날짜 켬은 오른쪽 아래 영역에 주황 픽셀이 생긴다.
- 검증: checks `unit-shader`, `types`, `arch`.
- 위험: canvaskit-wasm을 jest에서 못 불러오면 원인을 기록하고 AC-006/AC-008은 TASK-008 시뮬레이터 확인만 남는다. 그 경우 이 태스크는 blocked로 기록한다(검사를 빼지 않는다).

### TASK-004 — 포트와 유스케이스(사진 고르기·저장·공유)

- 목적: REQ-001, REQ-007, REQ-008, REQ-009. AC-003(권한 거부 결과), AC-012, AC-014, AC-015, AC-016, AC-017.
- 선행: TASK-002.
- 대상: `src/application/{ports.ts,pick-photo.ts,export-photo.ts,index.ts}`, `tests/application/*.test.ts`(가짜 포트).
- 계약: `pickPhoto()` → `{kind:'picked',photo}|{kind:'cancelled'}|{kind:'denied'}|{kind:'failed'}`. `createPhotoExporter(deps)`의 `save(edit)`, `share(edit)` → `saved|shared|cancelled|denied|failed`, 진행 중 두 번째 호출은 같은 Promise를 돌려준다. 실패만 `ErrorReporter.report(error, {feature})`로 보고하고 거부·취소는 보고하지 않는다.
- 완료 조건: 위 결과별 테스트, 저장 중 중복 호출 시 렌더·저장 포트가 1번만 호출, 원본 URI가 보관함 저장 인자에 없음.
- 검증: checks `unit-app`, `types-core`, `arch`.

### TASK-005 — Sentry 연결(정리 함수·어댑터·초기화)

- 목적: REQ-009. AC-018, AC-019. sentry-observability A절과 `assets/plan-tasks.md` TASK-002·003·004를 이 저장소에 맞춘 것.
- 선행: TASK-004.
- 대상: `src/infrastructure/sentry/{scrub.ts,sentry-reporter.ts}`, `src/bootstrap/sentry.ts`, `src/app/_layout.tsx`(Sentry.wrap), `metro.config.js`(`getSentryExpoConfig`), `app.config.ts`(`@sentry/react-native/expo` 플러그인, org/project는 env `SENTRY_ORG`/`SENTRY_PROJECT`), `.env.example`, `.gitignore`(`.env.local`), `sentry.guard.json`(허용 경로: infrastructure/sentry, bootstrap, src/app/_layout.tsx), `tests/infrastructure/sentry.test.ts`.
- 계약: DSN은 `EXPO_PUBLIC_SENTRY_DSN`. 없으면 `enabled:false`. `sendDefaultPii:false`, `beforeSend`/`beforeBreadcrumb`가 파일 URI·경로, EXIF·GPS, 이메일, IP, 기기 이름을 지운다. 샘플링은 개발 1.0/운영 0.1.
- 완료 조건: 정리 함수가 위 값을 지우고 feature 태그는 남김, DSN 없음 → init 옵션 `enabled:false`이고 앱 루트 렌더가 예외 없음, Sentry 정적 검사 통과.
- 검증: checks `unit-sentry`, `sentry-guard`, `types`, `arch`.

### TASK-006 — 디자인 계약과 공통 컴포넌트

- 목적: REQ-002, REQ-003, REQ-004, REQ-005, REQ-006 화면의 기반(PRD NFR-002, NFR-003). AC 없음(기반 작업, 화면 AC는 TASK-007).
- 선행: TASK-001.
- 대상: `docs/design-contract.md`, `design.config.cjs`, `eslint.design.mjs`(eslint.config.js에 합침), `scripts/check-design-report.mjs`, `src/presentation/theme/tokens.ts`, `src/presentation/components/{Button,Toggle,IntensitySlider,PresetChip,Notice}.tsx`, `tests/design/{design-states.test.tsx,design.fixtures.tsx}`.
- 완료 조건: 버튼(기본·눌림·disabled·loading), 토글(켬·끔), 슬라이더(0·50·100 값 표시), 프리셋 칩(선택·비선택), 안내(info·error·permission) 케이스가 모두 첫 시도에 통과. 토큰 밖 색·간격 literal이 lint 오류.
- 검증: checks `lint`, `design-cases`(jest json 리포트 → check-design-report), `types`.

### TASK-007 — 화면과 조립(첫 화면·편집 화면)

- 목적: REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009 사용자 흐름 F-1~F-4. AC-001, AC-002, AC-003, AC-004, AC-005, AC-007, AC-008, AC-012, AC-014, AC-015, AC-016.
- 선행: TASK-003, TASK-004, TASK-005, TASK-006.
- 대상: `src/presentation/screens/{HomeScreen,EditorScreen}.tsx`, `src/infrastructure/{picker,library,sharing}/*.ts`, `src/bootstrap/container.ts`, `src/app/{index,edit}.tsx`, `tests/presentation/*.test.tsx`.
- 완료 조건: 화면 테스트(가짜 포트 주입)로 사진 선택→편집 화면, 취소 시 첫 화면 유지, 권한 거부 안내+[설정 열기], 프리셋 6개·첫 번째 selected, 다른 프리셋 선택 시 selected 이동과 렌더 값 변경, 강도 50 유지, 토글 checked, 저장 성공 알림·중복 방지, 거부/실패 안내 구분, 공유 호출.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`, `sentry-guard`.

### TASK-008 — 시뮬레이터 통합 확인과 Sentry 도착 확인

- 목적: REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009 통합. AC-020과 TASK-003·TASK-007 AC의 실제 화면 확인.
- 선행: TASK-007.
- 대상: 실행 기록 `docs/plans/mongrong-v1.execution.md`, 캡처 `docs/verify/*.png`.
- 절차: `DEVELOPER_DIR=… pnpm exec expo run:ios`로 개발 빌드 → 시뮬레이터 사진 보관함에 시험 사진 추가(`xcrun simctl addmedia`) → F-1(프리셋 6개 각각, 강도 0/50/100, 그레인·빛샘·날짜) 캡처 → 저장 후 보관함 확인 → 공유 시트 확인 → 권한 거부 상태(`xcrun simctl privacy booted revoke photos`)에서 F-3 확인 → 큰 글자(`content_size extra-extra-large`) 캡처. 캡처는 직접 열어 확인한다. AC-020: `EXPO_PUBLIC_SENTRY_DSN`이 있으면 테스트 에러 → `sentry_issues.py`로 도착·원본 줄 확인 후 테스트 코드 제거, 없으면 미검증으로 기록.
- 완료 조건: 위 화면 확인 결과가 실행 기록에 있고 전체 검사와 JS 번들 빌드가 최종 코드에서 통과.
- 검증: checks `check-all`, `test-all`, `bundle-ios`(`expo export --platform ios`).

## 5. 통합 검증과 출시

- 정적: `pnpm check`(arch → lint → typecheck → typecheck:core), Sentry 정적 검사.
- 테스트: `pnpm test:ci` 전체.
- 빌드: `pnpm exec expo export --platform ios`(JS 번들·소스맵). 네이티브 빌드는 TASK-008의 `expo run:ios`.
- CI: v1 범위 밖(원격 저장소 없음). 커밋·푸시·배포는 사용자 요청 시에만.
- 화면: TASK-008 행렬(기본 글자·큰 글자, 라이트 모드만 — 앱은 어두운 배경 하나로 고정, `userInterfaceStyle: dark`).

## 6. 미결정·검토 결과·변경 이력

- 비차단: PRD A-1~A-4, Q-1. AC-020은 사용자의 DSN이 있어야 검증된다.
- 구조 검증(2026-11-18): `validate_plan.py docs/plans/mongrong-v1.tasks.json --plan docs/plans/mongrong-v1.md --require-unblocked` → valid, 오류·경고 0, 순서 TASK-001 → 002 → 006 → 004 → 003 → 005 → 007 → 008. 첫 실행에서 TASK-001·007·008 절이 `REQ-001~REQ-009` 범위 표기라 ID 대조에 실패해 ID를 나열하도록 고쳤다.
- 내용 검토(2026-11-18): REQ 9개·AC 20개가 모두 담당 태스크를 가진다. AC-006·AC-008은 셰이더 픽셀 테스트(TASK-003)와 캡처(TASK-008)가 함께 맡는다. 화면 AC는 TASK-007의 화면 테스트와 TASK-008 캡처가 맡는다. 수정한 결함: (1) TASK-003이 TASK-004의 포트 타입에 기대는 숨은 순서 → TASK-003 선행에 TASK-004 추가. (2) `src/app` 경로 파일이 presentation에 있으면 bootstrap을 부를 수 없어 bootstrap으로 매핑. (3) 테스트를 `src` 옆이 아닌 `tests/`에 두어 production→test 규칙과 코어 타입 검사가 섞이지 않게 함.
- 첫 실행 가능 작업: TASK-001.
