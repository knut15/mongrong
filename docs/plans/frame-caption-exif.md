# 구현 계획 — 카메라 프레임에 카메라 정보·노출이 빠지는 문제

- 기준: [brief](../prd/frame-caption-exif.md) · 추적: [frame-caption-exif.tasks.json](frame-caption-exif.tasks.json) · 2026-11-20 · 브랜치 `fix/frame-caption-exif`(release에서 분기)

## 태스크

### TASK-001 — 모델 보충과 노출 줄 유지
- REQ/AC: REQ-001, AC-001, AC-002, AC-003, AC-004. 선행: 없음.
- 대상: `src/domain/camera.ts`(`modelName`: Model → LensModel 앞부분 → Make), `src/domain/frame.ts`(`frameCaption`), `src/infrastructure/device/photo-picker.ts`(촬영 사진에 기기 make·model 보충), `tests/domain/frame.test.ts`, `tests/domain/camera.test.ts`, `tests/infrastructure/photo-picker.test.ts`.
- 절차: 실패하는 회귀 테스트(AC-001·002·003) → 수정 → 검사. 실기기 확인(AC-004)은 Release 빌드를 아이폰에 설치해 사용자에게 요청하고 결과를 실행 기록에 적는다.
- 검증: checks `domain-tests`, `infra-tests`, `verify`.
