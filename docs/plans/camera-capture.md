# 구현 계획 — 찍고 바로 편집하기

- 기준: [brief](../prd/camera-capture.md) · 추적: [camera-capture.tasks.json](camera-capture.tasks.json) · 2026-11-18

## 기술 방향

- application: `PickResult`에 `{ kind: 'unavailable' }`을 더하고 `PhotoPicker`에 `capture()`를 더한다. 유스케이스 `capturePhoto`는 `pickPhoto`와 같은 규칙(거부·취소·없음은 보고 안 함, 실패만 `capture-photo` 보고)이다.
- infrastructure: `ExpoPhotoPicker.capture()`는 `expo-device`의 `isDevice`가 아니면 `unavailable`을 돌려준다(시뮬레이터에서 시스템 카메라를 열면 iOS가 예외를 던진다). 기기에서는 카메라 권한을 요청하고 `launchCameraAsync`(EXIF 포함)로 찍는다.
- presentation: 첫 화면 [촬영], 편집 화면 위 막대 촬영 `IconButton`(`camera`). 안내 문구에 카메라 권한·카메라 없음을 더한다.
- 설정: `app.json`의 expo-image-picker `cameraPermission` 문구. 네이티브 설정이 바뀌므로 개발 빌드를 다시 만든다.

## 태스크

### TASK-001 — 촬영 포트·유스케이스·어댑터
- REQ/AC: REQ-001, REQ-002, AC-003, AC-004, AC-005, AC-007, AC-008. 선행: 없음.
- 대상: `src/application/{ports,pick-photo}.ts`, `src/infrastructure/device/photo-picker.ts`, `app.json`, `tests/application/use-cases.test.ts`, `tests/infrastructure/photo-picker.test.ts`.
- 검증: checks `unit-app`, `unit-picker`, `camera-config`, `types`, `arch`.

### TASK-002 — 첫 화면 [촬영]과 편집 화면 촬영 아이콘
- REQ/AC: REQ-001, REQ-002, AC-001, AC-002, AC-003, AC-004, AC-006. 선행: TASK-001.
- 대상: `src/presentation/screens/{HomeScreen,EditorScreen}.tsx`, `src/app/{index,edit}.tsx`, `src/bootstrap/container.ts`, `tests/presentation/screens.test.tsx`.
- 검증: checks `unit-ui`, `design-cases`, `lint`, `types`, `arch`.

### TASK-003 — 개발 빌드와 시뮬레이터 확인
- REQ/AC: REQ-001, REQ-002, AC-009. 선행: TASK-002.
- 절차: 카메라 권한 문구가 들어간 개발 빌드를 다시 만들고, 시뮬레이터에서 [촬영] → "카메라를 쓸 수 없어요" 안내를 캡처한다(`docs/verify/90-*.png`). 실제 촬영은 iPhone이 연결되면 확인하고, 아니면 미검증으로 기록한다.
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ 2개의 문장이 AC-001~009와 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
