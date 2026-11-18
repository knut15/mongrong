# 구현 실행 기록 — MONGRONG v1

상태와 명령 근거의 원본은 [mongrong-v1.execution.json](mongrong-v1.execution.json)이다. 아래 `#번호`는 그 evidence 번호다.

## 기준과 범위

- PRD [docs/prd/mongrong-v1.md](../prd/mongrong-v1.md), 계획 [mongrong-v1.md](mongrong-v1.md) / [tasks.json](mongrong-v1.tasks.json)(version 3, validate_plan 통과).
- 저장소 `~/workspace/mongrong`, 커밋 없음. 범위는 TASK-001~008 전체.

## 태스크 상태

| TASK | 상태 | 최종 근거 | 남은 것 |
| --- | --- | --- | --- |
| TASK-001 스캐폴드·검사 | verified | #64~ | — |
| TASK-002 도메인 | verified | 최종 일괄 재검증 | — |
| TASK-003 셰이더·렌더러 | verified | 리뷰 R-1·R-3 수정 후 재검증 | — |
| TASK-004 유스케이스 | verified | 최종 일괄 재검증 | — |
| TASK-005 Sentry | verified | 최종 일괄 재검증 | AC-020은 TASK-008 |
| TASK-006 디자인 계약 | verified | 최종 일괄 재검증 | — |
| TASK-007 화면·조립 | verified | 리뷰 R-2 수정 후 재검증 | — |
| TASK-008 통합 확인 | verified | #121 check-all, #122 test-all(74개), #123 bundle-ios, 아래 화면 확인 | AC-020 미검증, 아래 미확인 항목 |

## 계획과 달라진 점

- TASK-001 완료 조건: `Date.now()` 금지는 `check-architecture.mjs`가 아니라 ESLint가 막으므로 문구를 고쳤다. 계획을 다시 검증하고 sync했다.
- TASK-005: 초기화 코드를 `src/bootstrap`이 아니라 `src/infrastructure/sentry/init.ts`에 두었다. Sentry 정적 검사의 기본 허용 경로를 넓히지 않으려는 것이다(`sentry.guard.json` 없음).
- 사진 넘기기: 라우트 매개변수 대신 메모리(`photoSession`)를 쓴다. 파일 주소가 Sentry 이동 기록에 남지 않게 하려는 것이다.

## 실패와 수정

- pnpm 11이 `@parcel/watcher` 빌드 스크립트 승인을 묻느라 설치가 10분 넘게 멈췄다. 입력을 받을 수 없는 프롬프트였다. diary처럼 `allowBuilds`에 `false`로 적어 해결했다. pnpm은 이 과정에서 출시된 지 얼마 안 된 Expo 패키지 9개를 `minimumReleaseAgeExclude`에 스스로 추가했다.
- ESLint 규칙 덮어쓰기: 아키텍처 템플릿과 디자인 템플릿이 둘 다 `no-restricted-syntax`를 써서, 이어 붙이면 domain의 `new Date()` 금지가 사라졌다(단순 결합 설정에서 exit 0으로 확인). `eslint.config.mjs`에서 선택자를 합치고 차단 테스트 2개를 추가했다.
- 편집 훅 파싱 오류: 디자인 템플릿만으로 lint하는 훅에서 토큰 파일이 TS 파서 없이 읽혀 `as const`에서 실패했다. 프로젝트 사본 `eslint.design.mjs`에 파서 항목을 더했다.
- 디자인 케이스 2건 실패: 알림 상자 전체가 `alert` 하나로 묶여 안의 버튼에 접근할 수 없었다. 역할을 문구로 옮겼다.
- 셰이더 테스트 검증: 노출에 5%를 곱하는 결함을 일부러 넣자 7개 중 2개가 실패했고, 원래 코드로 되돌렸다.
- 리뷰 결함 R-1~R-4: [리뷰 기록](mongrong-v1.review.md).

## 화면 확인(iPhone 18 Pro 시뮬레이터, 2026-11-18)

개발 빌드(`expo run:ios`)를 설치하고 Metro를 8082 포트로 띄웠다(8081은 다른 Expo 서버가 쓰고 있었다). 처음에 `CI=1`로 띄운 Metro는 파일 변경을 감시하지 않아 수정이 반영되지 않았다. 일반 모드로 다시 띄웠다. 조작은 idb(사용자 승인 후 설치), 캡처는 `simctl io screenshot`으로 했다. 캡처는 모두 직접 열어 보았다(`docs/verify/`).

| 확인 | 결과 | 캡처 |
| --- | --- | --- |
| 첫 화면 | 제목·[사진 고르기] 정상 | 01-home.png |
| 사진 선택기(AC-001) | 시스템 선택기가 "비공개 접근"으로 열림. 보관함 전체 권한을 묻지 않음 | 04-picker.png |
| 편집 화면 기본(AC-004) | 몽롱 선택, 그레인 켬, 강도 100 | 05-editor-default.png |
| R-4 레이아웃 결함 | 수정 전: 프리셋 목록이 세로 공간을 차지해 빈 띠가 생김. 수정 후 정상 | 02-editor-initial.png → 05 |
| 빛샘·날짜(AC-008, AC-011) | 오른쪽 위 붉은 번짐, 촬영일 없는 사진에 오늘 `'26 11 18` | 06-leak-date.png |
| 흑백·강도 52(AC-005, AC-007) | 절반 정도 탈색, 썸네일도 같은 강도 | 07-mono-half.png |
| 저장 권한 거부(AC-015, F-3) | add-only 권한 창에 앱 문구 표시 → 거부 → 안내와 [설정 열기] | 08, 09 |
| EXIF 촬영일(AC-010) | 6000×4000 사진(2023-08-15)에 `'23 08 15` | 10-exif-date.png |
| 저장(AC-012, AC-013) | 보관함에 IMG_0010.JPG 4096×2731 추가. 내용이 미리보기와 같음(몽롱·그레인·각인). 원본 IMG_0008은 그대로 | 12-saved-file.jpg |
| 공유(AC-016) | 공유 시트에 결과 JPEG(3MB) | 13-share.png |

확인하지 못한 것:

- 선택 취소(AC-002)와 사진 선택 시 권한 거부(AC-003)는 기기에서 확인하지 않았다. iOS 시스템 선택기는 권한을 묻지 않으므로 AC-003의 거부 상태는 iOS에서 생기지 않는다. 화면 테스트로만 검증했다.
- 큰 글자: `content_size`를 바꿔도 실행 중인 앱에 반영되지 않았다. 앱을 다시 시작해서 확인하지 않았다.
- VoiceOver 읽기 순서, 세로 사진 방향, 미리보기 반응 속도는 확인하지 않았다.
- 같은 시뮬레이터를 사용자가 함께 조작했다(오후 프리셋 저장본 IMG_0011, 강도 45 등). 위 표에는 Claude가 직접 누르고 확인한 단계만 적었다.
- AC-020 실제 Sentry 도착: DSN이 없어 확인하지 않았다(미검증).
