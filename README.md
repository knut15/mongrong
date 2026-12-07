# MONGRONG

![Expo](https://img.shields.io/badge/Expo-58.0.26-000020?style=flat-square&logo=expo&logoColor=white)![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?style=flat-square&logo=react&logoColor=white)![React](https://img.shields.io/badge/React-19.3.0-61DAFB?style=flat-square&logo=react&logoColor=white)![Expo Router](https://img.shields.io/badge/Expo_Router-58.0.32-000020?style=flat-square&logo=expo&logoColor=white)![Skia](https://img.shields.io/badge/Skia-2.14.0-000000?style=flat-square)![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?style=flat-square&logo=typescript&logoColor=white)![pnpm](https://img.shields.io/badge/pnpm-11.20.0-F69220?style=flat-square&logo=pnpm&logoColor=white)

사진 한 장에 필름 느낌을 입히는 iOS 앱이다. 보관함에서 사진을 고르거나 바로 찍으면, 필름 16가지와 필름마다 3개씩 있는 레시피 중 하나를 골라 강도와 밝기·대비·색온도·그레인 같은 편집 값을 조절하고, 원본과 좌우로 비교한 뒤 보관함에 저장하거나 공유한다. 그레인·빛샘·날짜 각인 효과는 기본으로 꺼져 있고 원할 때 켠다. 화면 색은 테마 6가지 중에서 고른다. 사진은 기기 안에서만 처리하고 어떤 서버에도 올리지 않는다. 처음 요구사항은 [PRD](docs/prd/mongrong-v1.md) 에 있고, 그 뒤 기능마다 짧은 brief 를 [docs/prd/](docs/prd/) 에 더했다.

| 첫 화면 | 필름 | 효과 | 프레임 | 편집 값 | 점 지도 |
| --- | --- | --- | --- | --- | --- |
| <img src="docs/screenshots/01-home.jpg" width="140" alt="첫 화면"> | <img src="docs/screenshots/02-film.jpg" width="140" alt="필름 고르기"> | <img src="docs/screenshots/03-effect.jpg" width="140" alt="효과"> | <img src="docs/screenshots/04-frame.jpg" width="140" alt="프레임"> | <img src="docs/screenshots/05-history.jpg" width="140" alt="편집 값"> | <img src="docs/screenshots/06-map.jpg" width="140" alt="점 지도"> |

## 무엇으로 만들었나

| 역할 | 쓰는 것 |
| --- | --- |
| 앱 | Expo SDK 58, React Native 0.88.1, React 19.3, `expo-router` 58.0.32 (화면 경로 파일은 `src/app/`) |
| 필름 효과 | `@shopify/react-native-skia` 2.14.0. 효과 하나를 SkSL 셰이더로 그린다(`src/infrastructure/render/film-shader.ts`). 미리보기와 저장이 같은 셰이더를 쓴다 |
| 사진 고르기·찍기 | `expo-image-picker` 58.0.10 (시스템 카메라 화면을 쓴다. 카메라가 없는 기기는 `expo-device` 로 막는다) |
| 저장·공유 | `expo-media-library` 58.0.14 (보관함 저장), `expo-sharing` 58.0.23 |
| 설정 저장 | `expo-file-system` 58.0.14 (고른 테마를 문서 폴더 `theme.json` 에 둔다) |
| 점 지도·장소 이름 | 지도 타일을 쓰지 않는다. Natural Earth 1:10m(퍼블릭 도메인)의 육지와 도시를 `scripts/build-geo-data.mjs` 로 0.05° 격자·한국어 도시 목록으로 줄여 `src/infrastructure/geo/atlas-data.ts` 에 넣었다. 한국 안의 이름은 행정동 경계로 판정한다: 통계청 SGIS 행정동 경계(공공누리 제1유형)를 [vuski/admdongkor](https://github.com/vuski/admdongkor) 가 보정한 자료(CC BY 4.0, ver20260701)를 `scripts/build-region-data.mjs` 로 약 100m 정밀도로 줄여 `src/infrastructure/geo/region-data.ts` 에 넣었다. 출처는 앱의 정보 페이지에도 표시한다. 위치는 인터넷으로 보내지 않는다 |
| 아이콘 | `expo-symbols` 58.0.5 (SF Symbol, iOS 전용) |
| 에러 수집 | `@sentry/react-native` 8.28.0. 코드는 연결했고 DSN 을 넣지 않으면 꺼진 채로 동작한다. 개인정보는 보내지 않는다(`sendDefaultPii: false`, 보내기 전 정리 함수) |
| 테스트 | `jest` 30.5.2, `jest-expo` 58.0.14, `@testing-library/react-native` 14.1.0. 셰이더는 `canvaskit-wasm` 0.41.0 으로 실제 픽셀을 그려 확인한다 |
| 코드 검사 | ESLint 9.39.5 (아키텍처·디자인 규칙은 저장소 안의 로컬 플러그인), `dependency-cruiser` 18.8.0 (계층 의존 방향), TypeScript `tsc` |
| 패키지 | pnpm 11.20.0. `pnpm-workspace.yaml` 의 `nodeLinker: hoisted` 로 설치한다 |

pnpm 11 은 `.npmrc` 의 `node-linker` 를 읽지 않는다. hoisted 설정은 `pnpm-workspace.yaml` 에만 둔다. `@sentry/cli`·`@parcel/watcher` 는 미리 빌드된 바이너리가 함께 들어오므로 `allowBuilds` 에서 설치 스크립트를 끈다(켜 두면 `pnpm install` 이 승인을 기다리며 멈춘다).

### 코드 구조

클린 아키텍처 계층으로 나누고, 안쪽 계층이 바깥을 모르도록 `pnpm arch:check` 가 막는다.

| 폴더 | 무엇 |
| --- | --- |
| `src/domain/` | 필름 16가지, 레시피 48개, 편집 값 계산, 날짜 각인 문구. 프레임워크를 모른다 |
| `src/application/` | 사진 고르기·찍기·저장·공유·테마 보관 유스케이스와 포트(인터페이스) |
| `src/infrastructure/` | Skia 렌더러, Expo 모듈 어댑터, 테마 파일, Sentry |
| `src/presentation/` | 화면·공통 컴포넌트·테마 색. 색과 간격은 토큰만 쓴다([디자인 계약](docs/design-contract.md)) |
| `src/bootstrap/`, `src/app/` | 구현을 조립하는 곳과 화면 경로 |

## 돌려 보기

```bash
pnpm install
pnpm start      # Metro 개발 서버
pnpm ios        # iOS 개발 빌드(처음 한 번, 네이티브 설정을 바꿨을 때)
pnpm check      # 아키텍처 검사 + lint + 타입 검사
pnpm test:ci    # 전체 테스트
```

Sentry 를 켜려면 `.env.example` 을 참고해 `.env.local`(gitignore) 에 `EXPO_PUBLIC_SENTRY_DSN` 을 넣는다. 소스맵 업로드 토큰은 `.env.local` 이나 셸 환경 변수에만 둔다.

`app.json` 의 권한 문구 같은 네이티브 설정을 바꿨다면 생성된 `ios/` 폴더를 지우고 `pnpm exec expo prebuild --platform ios` 로 다시 만든 뒤 빌드한다. `expo config` 출력만 보고 반영됐다고 판단하지 않는다(카메라 권한 문구가 빌드 결과물에 빠졌던 적이 있다).

iOS 는 2026-11-18 에 iPhone 18 Pro 시뮬레이터에서 개발 빌드로 돌렸다. Android 는 이 맥에 빌드 환경이 없어 아직 돌려 보지 않았다.

## 어디까지 왔나

2026-11-18 기준이다. 기능마다 brief → 구현 계획(태스크) → 구현 → 리뷰 순서로 진행하고, 태스크 하나가 검증되면 커밋한다.

| 기능 | 상태 |
| --- | --- |
| 기본 앱(사진 고르기, 필름, 강도, 효과, 날짜 각인, 저장·공유, Sentry 연결) | 끝남 |
| 필름 16가지, 필름마다 고유한 그레인 | 끝남 |
| 편집 화면 탭(필터·이펙트·편집), 편집 값은 필름 값에서 시작 | 끝남 |
| 원본 좌우 비교, 눈금 게이지 | 끝남 |
| 카메라로 찍고 바로 편집 | 끝남. 시뮬레이터에는 카메라가 없어 실제 iPhone 촬영은 아직 확인하지 않았다 |
| 레시피(필름마다 3개, 48개) | 끝남 |
| 필름 강도 기본 70, 이펙트 기본 끔 | 끝남 |
| 색 테마 6가지(기본 몽롱), 어느 화면에서든 바꾸기 | 끝남 |
| 토스트 알림, 사진을 누르고 있으면 원본 | 끝남 |
| 사진을 밀면 찍은 곳의 점 지도(사진 GPS) | 끝남 |
| 정보 페이지: 행정동 이름, 카메라·렌즈·촬영 설정 | 끝남 |

`pnpm check` 는 0 에러, `pnpm test:ci` 는 186 passed 다(2026-11-18).

## 문서

| 문서 | 무엇 |
| --- | --- |
| [docs/prd/](docs/prd/) | 처음 PRD(`mongrong-v1.md`)와 기능별 brief. 요구사항(REQ)과 수용 기준(AC) |
| [docs/plans/](docs/plans/) | 기능별 구현 계획(`*.md`, `*.tasks.json`), 실행 기록(`*.execution.json`), 리뷰(`*.review.md`) |
| [docs/design-contract.md](docs/design-contract.md) | 디자인 계약. 토큰, 테마 색, 컴포넌트, 접근성 기준 |
| [docs/verify/](docs/verify/) | 시뮬레이터 확인 캡처(파일 이름 앞 번호가 기능 순서). 저장소에는 축소본만 둔다 |
| [design.config.cjs](design.config.cjs), [architecture.config.cjs](architecture.config.cjs) | 디자인·아키텍처 검사 설정 |
