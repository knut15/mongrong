# MONGRONG v1 구현 리뷰

- 날짜: 2026-11-18. 기준: [PRD](../prd/mongrong-v1.md), [계획](mongrong-v1.md), [실행 기록](mongrong-v1.execution.json). 저장소는 커밋 없이 모두 미커밋 상태다.
- 리뷰한 사람: 구현한 Claude 본인. 독립 리뷰가 아니다.
- 방법: PRD의 REQ/AC마다 계획 태스크 → 실제 진입 경로(`src/app/*` → 화면 → 유스케이스 → 어댑터) → 테스트와 근거를 따라갔다. 외부 API(expo-file-system, expo-media-library)는 설치된 버전의 타입·네이티브 코드를 직접 읽었다.

## 요구사항 대응

| REQ/AC | 코드 경로 | 근거 | 판정 |
| --- | --- | --- | --- |
| REQ-001 / AC-001~003 | `src/app/index.tsx` → `HomeScreen` → `pickPhoto` → `ExpoPhotoPicker` | 화면·유스케이스 테스트 | 구현·자동 검증. 실제 선택기 화면은 미확인 |
| REQ-002 / AC-004, 005 | `EditorScreen` 프리셋 목록 → `FilmPreview` → `drawFilm` → SkSL | 화면 테스트, CanvasKit 픽셀 테스트 | 구현·자동 검증. 기기 화면 미확인 |
| REQ-003 / AC-006, 007 | `IntensitySlider` → `effectiveParams` → 셰이더 | 강도 0 픽셀 차 ≤1/255(6개 프리셋), 50 유지 | 구현·자동 검증 |
| REQ-004·005 / AC-008, 009 | 토글 → `filmUniforms` → 셰이더 그레인·빛샘 | 픽셀 테스트(켬·끔, 시드 고정) | 구현·자동 검증 |
| REQ-006 / AC-010, 011 | `stampDate`·`formatDateStamp` → `dateStampRects` | 단위·픽셀 테스트 | 구현·자동 검증 |
| REQ-007 / AC-012~015 | `createPhotoExporter.save` → `SkiaPhotoRenderer` → `ExpoPhotoLibrary` | 유스케이스·화면·렌더러 테스트 | 구현·자동 검증. 실제 보관함 저장 미확인 |
| REQ-008 / AC-016 | `share` → `ExpoSharer` | 유스케이스·화면 테스트 | 구현·자동 검증. 공유 시트 미확인 |
| REQ-009 / AC-017~019 | 유스케이스 실패 보고, `scrub.ts`, `init.ts`, 미리보기 실패 보고 | 단위 테스트, Sentry 정적 검사 | 구현·자동 검증 |
| REQ-009 / AC-020 | — | DSN 없음 | 미검증 |

## 발견한 결함

| ID | 심각도 | 관련 | 조건과 영향 | 위치 | 상태 |
| --- | --- | --- | --- | --- | --- |
| R-1 | 높음 | REQ-007, REQ-008, TASK-003 | `File.write`는 Promise인데 기다리지 않았다. 쓰기가 끝나기 전에 보관함 저장·공유가 시작되어 빈 파일이나 없는 파일을 넘길 수 있다 | `src/infrastructure/render/skia-renderer.ts` `SkiaPhotoRenderer.render` | 수정·검증(회귀 테스트가 수정 전 실패, 수정 후 통과) |
| R-2 | 중간 | REQ-009, F-4, TASK-007 | 미리보기가 사진을 읽지 못하거나 셰이더가 실패하면 빈 칸만 남았다. 안내도 보고도 없었다 | `FilmPreview.tsx`, `EditorScreen.tsx` | 수정·검증(`onError` → 안내 + `preview` 기능으로 한 번만 보고) |
| R-4 | 중간 | REQ-002, NFR-002, TASK-007 | 가로 프리셋 목록(ScrollView)이 남는 세로 공간을 차지해 프리셋 아래에 큰 빈 띠가 생기고 미리보기가 작아졌다. jest는 레이아웃을 보지 않아 시뮬레이터 캡처에서만 드러났다 | `EditorScreen.tsx` `presetRow` | 수정·캡처 확인(02 → 05) |
| R-3 | 중간 | REQ-001, TASK-003 | 미리보기 이미지 캐시가 비워지지 않아 사진을 고를 때마다 원본 해상도 디코드가 메모리에 쌓였다(6000×4000이면 장당 약 96MB) | `FilmPreview.tsx` | 수정·검증(마지막 사진 하나만 기억하는 `latestCache`와 테스트) |

R-4까지 고친 최종 코드에서 모든 태스크 검사를 다시 실행했다(evidence #94~#123). 전체 테스트는 74개이고 모두 통과했다.

## 확인했지만 결함으로 보지 않은 것

- 사진 방향: Skia의 인코딩 이미지 디코드는 EXIF 방향을 적용하므로 세로 사진도 바로 설 것으로 본다. 다만 시뮬레이터에서 세로 사진으로 확인하지 않았다(아래 남은 확인).
- 미리보기 성능(PRD NFR-005): 슬라이더를 움직일 때마다 미리보기 7개가 원본 해상도로 다시 그려진다. 목표 수치가 없고 기기에서 측정하지 않았다. 끊기면 미리보기용으로 줄인 이미지를 쓰는 개선이 필요하다.
- 릴리스 빌드의 소스맵 업로드: `SENTRY_AUTH_TOKEN`이 없으면 Sentry 빌드 단계가 실패할 수 있다. 개발 빌드는 성공했다. 릴리스 빌드는 v1 범위 밖이다.

## 남은 확인

- 시뮬레이터 화면 확인은 idb를 설치한 뒤 수행했다. 결과와 확인하지 못한 항목은 [실행 기록](mongrong-v1.execution.md)의 화면 확인 절에 있다.
- AC-020 실제 Sentry 도착 확인: DSN·토큰이 필요하다.
