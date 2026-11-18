# MONGRONG v1 워크플로우

이 문서는 연결과 재개를 위한 요약이다. 태스크 상태·명령 근거의 원본은 [mongrong-v1.execution.json](mongrong-v1.execution.json)이며, 아래 요약만으로 통과하지 않는다.

## 범위와 현재 단계

- 요청: "workspace에 필름느낌의 필터 앱을 만들꺼야" → 앱 이름 MONGRONG, 폴더 `~/workspace/mongrong`(소문자). 하네스 전체 흐름(PRD → 계획 → 구현 → 리뷰) 시험.
- 저장소: `~/workspace/mongrong`, git `main`, 커밋 없음(모두 미커밋).
- 현재 단계: 완료(제한 있음). execution `check --final` 통과(8/8 verified). 미검증: AC-020(DSN 필요), 큰 글자·VoiceOver·세로 사진·선택 취소의 기기 확인.

## 기준 문서와 산출물

| 항목 | 파일 | 상태 |
| --- | --- | --- |
| PRD | [docs/prd/mongrong-v1.md](../prd/mongrong-v1.md) | 검토 가능, 사용자 승인 전. 가정 A-1~A-4 |
| 계획 / 태스크 | [mongrong-v1.md](mongrong-v1.md), [mongrong-v1.tasks.json](mongrong-v1.tasks.json) | version 3, validate_plan 통과 |
| 아키텍처·디자인 계약 | [architecture.config.cjs](../../architecture.config.cjs), [docs/design-contract.md](../design-contract.md) | 검사 연결됨 |
| 실행 기록 | [mongrong-v1.execution.json](mongrong-v1.execution.json), [mongrong-v1.execution.md](mongrong-v1.execution.md) | 8/8 verified |
| 리뷰 | [mongrong-v1.review.md](mongrong-v1.review.md) | 결함 4건(R-1~R-4) 수정·재검증, 자기 리뷰 |

## 단계 통과 근거

| 단계 | 내용 | 근거 |
| --- | --- | --- |
| PRD | write-prd 검토 기준으로 자체 검토, 결함 4건 수정 | PRD 10절 |
| 계획 | 구조 검증 + 내용 검토, 결함 3건 수정 | 계획 6절 |
| 개발 | TASK별 checks를 execution.py run으로 실행 | execution.json evidence |
| 리뷰 | PRD→코드→근거 대조, 결함 3건 | review.md |
