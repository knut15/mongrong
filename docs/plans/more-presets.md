# 구현 계획 — 필름 프리셋 더하기

- 기준: [brief](../prd/more-presets.md) · 추적: [more-presets.tasks.json](more-presets.tasks.json) · 2026-11-18

## 기술 방향

- 프리셋은 도메인(`src/domain/preset.ts`)의 값 묶음이라 셰이더를 바꾸지 않는다. 색온도 +는 따뜻하게, 색조 +는 마젠타 쪽이다(셰이더식 그대로).
- 미리보기 축소는 도메인 `exportSize`와 같은 계산(`previewSize`, 최대 1600)을 쓰고, infrastructure의 이미지 캐시가 디코드 직후 한 번 줄인다.

## 태스크

### TASK-001 — 16개 프리셋과 픽셀 검증
- REQ/AC: REQ-001, AC-001, AC-002, AC-003, AC-004. 선행: 없음.
- 대상: `src/domain/preset.ts`, `tests/domain/domain.test.ts`, `tests/infrastructure/film-shader.test.ts`, `tests/presentation/screens.test.tsx`(개수 가정 확인).
- 완료 조건: 16개 순서·이름 테스트, 모든 쌍이 서로 다른 렌더, 강도 0 항등, 장면별 색 방향 테스트 통과.
- 검증: checks `unit-domain`, `unit-shader`, `unit-ui`, `types-core`.

### TASK-002 — 미리보기 축소
- REQ/AC: REQ-002, AC-005. 선행: TASK-001.
- 대상: `src/domain/export-size.ts`(`previewSize`), `src/infrastructure/render/FilmPreview.tsx`, `src/infrastructure/render/skia-renderer.ts`(축소 함수), 테스트.
- 완료 조건: 6000×4000 → 1600×1067, 1600 이하 그대로. 저장 경로는 원본 디코드를 쓴다.
- 검증: checks `unit-domain`, `unit-render`, `types`, `arch`, `lint`.

### TASK-003 — 시뮬레이터 확인
- REQ/AC: REQ-001, AC-004, AC-006. 선행: TASK-002.
- 절차: 같은 사진에서 16개 썸네일 줄을 캡처하고(넘겨 가며), 석양·겨울·흑백을 큰 미리보기로 캡처해 직접 확인한다(`docs/verify/30-*.png`).
- 검증: checks `check-all`, `test-all`.

## 검토

- REQ-001·002의 문장이 AC-001~006과 모두 연결된다. 구조 검증(2026-11-18): `validate_plan.py … --require-unblocked` valid, 오류·경고 0.
