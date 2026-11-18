# 구현 계획 — 좌우 원본 비교와 눈금 게이지

- 기준: [brief](../prd/compare-gauge.md) · 추적: [compare-gauge.tasks.json](compare-gauge.tasks.json) · 2026-11-18

## 기술 방향

- 눈금 게이지: `IntensitySlider`의 겉(이름·props)은 그대로 두고 속을 가로 `ScrollView` 눈금자로 바꾼다. 스크롤 위치 x → 값 `min + round(x / 단위폭)`, 값 → `scrollTo`. 가운데 기준선은 고정 View다. 접근성은 `adjustable` 역할과 increment·decrement 동작이다. 기본 슬라이더 패키지는 더 쓰지 않는다.
- 좌우 비교: `PreviewProps`에 `split?: number | null`(미리보기 박스 폭 기준 0~1)을 더한다. `FilmPreview`는 지금 설정으로 전체를 그린 뒤, 박스 왼쪽 `split` 부분만 잘라 원본 설정으로 덧그린다. 구분선·손잡이·라벨은 공통 컴포넌트 `CompareSlider`가 미리보기 위에 겹친다. 누르거나 끄는 손가락 위치(locationX)가 곧 구분선 위치이고(응답자 이벤트, React 컴파일러 lint가 렌더 중 ref 접근을 막아 PanResponder 대신 썼다), 스크린리더용으로 adjustable 역할을 준다. `CompareButton`은 누르고 있기에서 켜고 끄기로 바뀐다.
- 저장 경로(`createPhotoExporter`)는 `split`을 모르므로 그대로다.

## 태스크

### TASK-001 — 눈금 게이지
- REQ/AC: REQ-002, AC-006, AC-007, AC-008, AC-009. 선행: 없음.
- 대상: `src/presentation/components/IntensitySlider.tsx`, `tests/design/design.fixtures.tsx`, `tests/presentation/screens.test.tsx`, `tests/presentation/gauge.test.tsx`.
- 완료 조건: 스크롤 위치↔값 변환, 범위 제한, 값 변경 시 위치 이동, 접근성 동작 테스트 통과. 디자인 케이스 통과.
- 검증: checks `unit-gauge`, `design-cases`, `lint`, `types`.

### TASK-002 — 좌우 원본 비교
- REQ/AC: REQ-001, AC-001, AC-002, AC-003, AC-004, AC-005. 선행: TASK-001.
- 대상: `src/presentation/components/{CompareSlider,CompareButton}.tsx`, `src/presentation/screens/EditorScreen.tsx`, `src/infrastructure/render/{FilmPreview.tsx,skia-renderer.ts}`, 테스트.
- 완료 조건: 켜고 끄기, 끌기·범위, 접근성, CanvasKit 분할 픽셀, 저장은 분할 없음.
- 검증: checks `unit-ui`, `unit-shader`, `design-cases`, `lint`, `types`, `arch`.

### TASK-003 — 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, AC-010. 선행: TASK-002.
- 절차: 비교 모드에서 구분선을 끌어 두 위치를 캡처하고, 강도·밝기 게이지를 끌어 캡처한다(`docs/verify/50-*.png`).
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 2개의 문장이 AC-001~010과 모두 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
