# 구현 계획 — 사진을 밀면 찍은 곳의 점 지도

- 기준: [brief](../prd/photo-map.md) · 추적: [photo-map.tasks.json](photo-map.tasks.json) · 2026-11-19

## 기술 방향

- 데이터: `scripts/build-geo-data.mjs`가 Natural Earth 1:10m 육지(`ne_10m_land`)를 0.05° 격자로 칠해 행마다 런 길이로 줄이고, 도시(`ne_10m_populated_places`)는 한국어 이름이 있는 것만 이름·위도·경도로 줄여 `src/infrastructure/geo/atlas-data.ts`에 쓴다. 원본 GeoJSON은 저장소에 넣지 않는다.
- domain `geo.ts`(순수): `GeoPoint`, EXIF GPS 값 변환(`fromExifGps`), 가운데·가로 km·열 수로 점 격자 좌표 만들기(`dotGrid`, 위도에 따라 경도 간격 보정), 거리(haversine), 가장 가까운 장소와 표시 문구(`placeLabel`, 좌표 문구 `formatCoordinate`).
- application 포트 `Atlas { isLand(point); places(): readonly Place[] }`. infrastructure `BundledAtlas`가 데이터를 처음 쓸 때 풀어 둔다. bootstrap이 주입한다.
- `Photo.location: GeoPoint | null`. `photo-picker.ts`가 EXIF `{GPS}`(또는 평평한 GPS 키)를 읽는다. 위치는 에러 보고에 들어가지 않는다(정리 함수가 이미 lat/lon/gps/location 키를 지운다, 테스트로 고정).
- presentation: 새 공통 컴포넌트 `PageDots`(페이지 점, 누르면 이동, `selected`)와 `DotMap`(점 격자·표시 점·장소 이름·좌표, 위치 없음 안내). 점은 육지만 `View`로 그린다(가로 41개, 수백~천 개). 편집 화면 사진 영역은 가로 `ScrollView`(pagingEnabled) 두 페이지: [HoldToCompare+미리보기] [DotMap]. 사진을 밀 때 원본 깜박임을 막으려고 `HoldToCompare`에 누름 지연(`unstable_pressDelay`)을 둔다. 사진을 바꾸면 첫 페이지로 스크롤.

## 태스크

### TASK-001 — 위치 읽기, 육지·도시 데이터, 점 격자·장소 이름
- REQ/AC: REQ-001, REQ-003, REQ-004, AC-001, AC-002, AC-005, AC-006. 선행: 없음.
- 대상: `scripts/build-geo-data.mjs`(새로), `src/infrastructure/geo/{atlas-data,bundled-atlas}.ts`(새로), `src/domain/{geo,index}.ts`, `src/application/{ports,index}.ts`, `src/infrastructure/{device/photo-picker,index}.ts`, `tests/domain/geo.test.ts`, `tests/infrastructure/{photo-picker,geo-atlas,sentry}.test.ts`, 사진을 만드는 테스트 fake.
- 검증: checks `unit-core`, `lint`, `types`, `arch`.

### TASK-002 — 밀어서 지도 화면
- REQ/AC: REQ-002, REQ-003, REQ-004, REQ-005, AC-003, AC-004, AC-007, AC-008. 선행: TASK-001.
- 대상: `src/presentation/components/{PageDots,DotMap,HoldToCompare,index}.tsx`, `src/presentation/screens/EditorScreen.tsx`, `src/bootstrap/container.ts`·`src/app/edit.tsx`(atlas 주입), `design.config.cjs`, `tests/design/design.fixtures.tsx`, `tests/presentation/screens.test.tsx`, `docs/design-contract.md`, `README.md`(데이터 출처).
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-003 — 시뮬레이터 확인
- REQ/AC: REQ-002, REQ-003, REQ-004, REQ-005, AC-009. 선행: TASK-002.
- 절차: GPS가 들어간 사진(제주·서울)과 GPS 없는 사진을 시뮬레이터 보관함에 넣고, 밀기 전·후 캡처(`docs/verify/N*-*.png`)를 직접 확인한다. 캡처는 필수 검사 전에 저장한다.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 5개가 AC-001~009와 연결된다. 사진 고르기의 실제 GPS 포함 여부는 기기 설정(위치 빼고 고르기)에 따라 다르며 실제 기기 확인은 사용자 몫으로 남긴다.
