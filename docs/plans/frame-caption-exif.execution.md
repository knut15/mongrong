# 실행 기록 — 카메라 프레임에 카메라 정보·노출이 빠지는 문제

근거 원본: [frame-caption-exif.execution.json](frame-caption-exif.execution.json) · 브랜치 `fix/frame-caption-exif`(release에서 분기)

## TASK-001 — 모델 보충과 노출 줄 유지
- 원인: `frameCaption`이 모델 이름이 없으면 노출 정보가 있어도 날짜 한 줄만 만들었다. 아이폰 사진 EXIF에서 Model이 빠지는 이유(호환 모드 변환·카메라 촬영 메타데이터)는 실기기 값을 직접 보지 못해 추정이다. expo-image-picker(iOS)는 `{Exif}`를 펼치고 `{TIFF}`를 합쳐 넘긴다(`node_modules/expo-image-picker/ios/ImageUtils.swift` `readExifFrom`).
- 변경: `modelName`(Model → LensModel의 " back"/" front" 앞부분 → Make), `frameCaption`(모델 없으면 날짜 + 노출 줄, 날짜도 없으면 노출 줄만), 촬영 사진에 Make·Model이 없으면 `expo-device`의 제조사·모델로 채움(보관함 사진은 채우지 않음).
- 회귀 테스트 4개 추가. 고치기 전 3개 실패 확인(나머지 1개는 보관함 사진을 채우지 않는 현재 동작 보호).
- 근거: evidence #1 domain-tests, #2 infra-tests, #3 verify PASS.
- AC-004: Release 빌드를 iPhone 15 Pro에 설치. 사용자가 2026-11-20 "1번 확인했어"로 카메라 프레임에 모델과 노출 줄이 보이는 것을 확인했다.
