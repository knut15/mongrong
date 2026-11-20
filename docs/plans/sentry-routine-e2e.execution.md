# 실행 기록 — Sentry 자동 수정 예약 작업 시험용 버그

근거 원본: [sentry-routine-e2e.execution.json](sentry-routine-e2e.execution.json)

## TASK-001 — 날짜 각인 저장에서 EXIF 날짜 없으면 예외가 나는 시험용 버그

- 변경: `src/application/export-photo.ts` 31번째 줄. `stampDate(photo.exifDate, …)`를 `stampDate((photo.exifDate as string).slice(0, 19), …)`로 바꿨다. 의도적으로 넣은 버그다.
- 계획과 달라진 점: 처음에는 `src/domain/date-stamp.ts`의 `parseExifDate`에서 `null` 검사를 뺐다. 그러자 편집 화면의 촬영 후 바로 편집 테스트(`exifDate: null`)가 `TypeError`로 실패했다(evidence #3). 되돌리고 테스트가 다루지 않는 저장 경로로 옮겼다. brief와 계획을 고친 뒤 재검증·sync했다.
- AC-001 재현: 커밋하지 않는 임시 jest 테스트로 `exifDate: null` 사진을 날짜 각인을 켜고 저장했다. 결과는 `failed`, 보고 에러는 `TypeError: Cannot read properties of null (reading 'slice')`, 보고 컨텍스트는 `{"feature":"save-photo"}`였다. 임시 파일은 지웠다.
- AC-002: evidence #5 `check-all` PASS, #6 `test-all` PASS. #4 `bug-present` PASS.
- AC-003: envelope API로 같은 에러와 스택(`render` 31번째 줄 ← `save`)을 보냈다. Sentry에 **MONGRONG-4** `TypeError: Cannot read properties of null (reading 'slice')`, culprit `render(src/application/export-photo)`, 상태 unresolved가 생겼다(2026-11-20 06:54 UTC). 보낸 이벤트의 `save` 프레임 줄은 52로 적었는데 실제 `render` 호출은 51번째 줄이다. 에러 난 줄(31)은 정확하다.
- 다음: 예약 작업이 MONGRONG-4를 잡아 `fix/sentry-mongrong-4` Draft PR을 여는지 본다.
