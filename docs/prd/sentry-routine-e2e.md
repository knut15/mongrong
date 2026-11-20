# Brief — Sentry 자동 수정 예약 작업 시험용 버그

- 문서 상태: 검토 가능 · 구현 계획 준비도: 준비됨 · 작성일 2026-11-20
- 근거: 사용자 요청(2026-11-20) "실제 버그하나 만들어줘". 예약 작업 "mongrong Sentry 이슈 자동 수정"이 Draft PR까지 여는지 확인하려면 저장소에 고칠 수 있는 실제 버그가 있어야 한다.
- 현재(코드 확인): `src/application/export-photo.ts`는 날짜 각인을 켜고 저장할 때 `stampDate(photo.exifDate, …)`를 부른다. `exifDate`가 `null`(EXIF 날짜 없는 사진, 카메라로 바로 찍은 사진)이면 오늘 날짜를 쓴다. 유스케이스 테스트(`tests/application/use-cases.test.ts`)는 `exifDate`가 있는 사진만 저장한다.
- 처음 시도: `src/domain/date-stamp.ts`의 `parseExifDate`에 버그를 넣었더니 편집 화면의 촬영 후 바로 편집 테스트(`exifDate: null`)가 실패했다. 기존 테스트를 깨지 않는 저장 경로로 옮겼다.

## 범위
- 포함: 날짜 각인을 켠 저장에서 `exifDate`가 `null`이면 예외가 나도록 의도적으로 바꾼다. 같은 스택을 가진 Sentry 이벤트 하나를 보낸다. 바뀐 코드를 `main`에 올린다.
- 비범위: 버그 수정(예약 작업이 Draft PR로 고친다), PR merge, Sentry 이슈 상태 변경.

## 요구사항

### REQ-001 — 고칠 수 있는 시험용 버그
- EXIF 날짜가 없는 사진을 날짜 각인을 켜고 저장하면 `TypeError`가 나서 저장 결과가 `failed`가 되고, `feature: save-photo`로 보고된다.
- 기존 검사와 테스트는 그대로 통과한다.
- 이 버그를 가리키는 Sentry 이벤트가 `mongrong` 프로젝트에 새 이슈로 생긴다.

## 수용 기준

| ID | 조건 | 기대 결과 | 검증 |
| --- | --- | --- | --- |
| AC-001 | `exifDate: null` 사진, 날짜 각인 켬, 저장 | 결과 `failed`, 보고 에러 `TypeError: Cannot read properties of null (reading 'slice')`, `feature: save-photo` | 임시 jest 테스트(커밋 안 함) + 코드 확인 명령 |
| AC-002 | 바뀐 코드 | `pnpm check`, `pnpm test:ci` 통과 | 명령 |
| AC-003 | 이벤트 전송 뒤 | `src/application/export-photo.ts`를 가리키는 새 미해결 이슈가 있다 | Sentry MCP 조회 |

## 미결정
- 없음. 예약 작업이 이 버그를 고치는 PR을 열면, 사용자가 검토 뒤 merge한다.
