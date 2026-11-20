# 구현 계획 — Sentry 자동 수정 예약 작업 시험용 버그

- 기준: [brief](../prd/sentry-routine-e2e.md) · 추적: [sentry-routine-e2e.tasks.json](sentry-routine-e2e.tasks.json) · 2026-11-20

## 기술 방향

- `src/application/export-photo.ts`의 날짜 각인에서 `photo.exifDate`를 `(photo.exifDate as string).slice(0, 19)`로 바꿔, `null`이면 `TypeError`가 나게 한다. 저장 유스케이스 테스트는 `exifDate`가 있는 사진만 쓰므로 통과한다.
- 처음에는 `src/domain/date-stamp.ts`에 넣었으나 편집 화면의 촬영 후 바로 편집 테스트가 깨져 되돌렸다.
- Sentry에는 같은 메시지와 스택(`src/application/export-photo.ts`의 `render` → `save`)을 가진 이벤트를 envelope API로 보낸다. DSN은 `.env.local`에서 읽고 출력하지 않는다.
- 코드는 `main`에 올린다. 예약 작업은 GitHub의 `main`을 받아서 고치기 때문이다.

## 태스크

### TASK-001 — 날짜 각인 저장에서 EXIF 날짜 없으면 예외가 나는 시험용 버그
- REQ/AC: REQ-001, AC-001, AC-002, AC-003. 선행: 없음.
- 대상: `src/application/export-photo.ts`.
- 절차: 버그 넣기 → checks 실행 → 커밋·push → Sentry 이벤트 전송 → 새 이슈 확인.
- 검증: checks `bug-present`(코드에 버그 줄이 있는지), `check-all`, `test-all`. 저장 실패 재현(AC-001)은 커밋하지 않는 임시 jest 테스트로, 새 이슈 확인(AC-003)은 Sentry 조회로 하고 실행 기록에 적는다.

## 검토

- REQ-001은 AC-001~003과 TASK-001에 연결된다. 이 버그는 예약 작업이 Draft PR로 고친다. 그 PR을 merge하면 버그가 사라진다.
