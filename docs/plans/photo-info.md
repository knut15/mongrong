# 구현 계획 — 지도 페이지에 행정구역 이름과 촬영 정보

- 기준: [brief](../prd/photo-info.md) · 추적: [photo-info.tasks.json](photo-info.tasks.json) · 2026-11-19

## 기술 방향

- 데이터: `scripts/build-region-data.mjs`가 admdongkor 행정동 GeoJSON의 각 고리를 Douglas–Peucker(0.001°, 약 100m)로 줄이고, 좌표를 1e-4° 정수의 차이값(zigzag varint, base64)으로 `src/infrastructure/geo/region-data.ts`에 쓴다. 이름은 "시도 약칭 시군구 읍면동"으로 만든다("성남시분당구"는 "성남시 분당구"로 나눈다). 원본 GeoJSON은 저장소에 넣지 않는다.
- `Atlas`에 `regionAt(point): string | null`을 더한다. `BundledAtlas`는 처음 쓸 때 경계를 풀어 행정동마다 경계 상자를 두고, 상자 안에서만 짝홀 규칙으로 점 포함 여부를 판정한다.
- domain `camera.ts`: `CameraInfo` 타입과 `cameraLine`·`settingsLine`·`formatShutter`·`formatTakenAt`. EXIF 읽기는 `photo-picker.ts`(iOS `{TIFF}`·`{Exif}`, Android 평평한 키)가 맡는다. `Photo.camera: CameraInfo | null`.
- presentation: 점 크기는 찍은 위치와의 격자 거리에 따라 간격의 0.62배(가까움)에서 0.2배(가장 먼 모서리)로 줄인다(REQ-005). `DotMap`에 `details`(촬영 정보 줄)와 출처 줄을 더한다. 위치가 없어도 촬영 정보를 보인다. `PageDots`는 버튼 폭을 `space.xl`로 줄이고 hitSlop으로 44pt를 맞춘다. 두 번째 페이지 이름은 "정보 보기"로 바꾼다. `EditorScreen`은 `atlas.regionAt(위치) ?? placeLabel(위치, …)`을 쓴다.

## 태스크

### TASK-001 — 행정동 경계 데이터와 regionAt
- REQ/AC: REQ-001, AC-001, AC-002. 선행: 없음.
- 대상: `scripts/build-region-data.mjs`(새로), `src/infrastructure/geo/{region-data,bundled-atlas}.ts`, `src/application/ports.ts`, `tests/infrastructure/geo-atlas.test.ts`, 테스트 fake atlas.
- 검증: checks `unit-core`, `lint`, `types`, `arch`.

### TASK-002 — 촬영 정보 읽기와 문구
- REQ/AC: REQ-002, AC-003, AC-004. 선행: 없음.
- 대상: `src/domain/{camera,index}.ts`, `src/application/ports.ts`, `src/infrastructure/device/photo-picker.ts`, `tests/domain/camera.test.ts`, `tests/infrastructure/photo-picker.test.ts`, 사진 fixture.
- 검증: checks `unit-core`, `lint`, `types`, `arch`.

### TASK-003 — 정보 페이지 화면, 페이지 점 간격, 출처, 점 크기
- REQ/AC: REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, AC-005, AC-006, AC-008. 선행: TASK-001, TASK-002.
- 대상: `src/presentation/components/{DotMap,PageDots}.tsx`, `src/presentation/screens/EditorScreen.tsx`, `tests/design/design.fixtures.tsx`, `tests/presentation/screens.test.tsx`, `docs/design-contract.md`, `README.md`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-004 — 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, AC-007. 선행: TASK-003.
- 절차: 남양주 GPS와 카메라 EXIF가 든 사진을 넣고 정보 페이지를 캡처(`docs/verify/P*-*.png`)해 직접 확인한다. 캡처는 필수 검사 전에 저장한다. 끝나면 아이폰에 다시 설치한다.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 5개가 AC-001~008과 연결된다. 경계 정밀도(약 100m)의 한계는 brief REQ-001에 적었다.
