# 구현 리뷰 — 와이드 위치 맞추기, 토이 필름 3종, 접사, 렌즈 필터

- 기준: [PRD](../prd/toy-macro-lens-wide.md), [계획](toy-macro-lens-wide.md), [실행 기록](toy-macro-lens-wide.execution.md) · 대상: 브랜치 `feat/toy-macro-lens-wide`(release `ef23fb4`에서 분기) · 2026-11-20
- 검토자: 구현한 세션이 직접 다시 읽었다(독립 리뷰 아님).

## 요구사항 대조

| REQ / AC | 코드 | 검증 근거 | 상태 |
| --- | --- | --- | --- |
| REQ-001 / AC-001 | `frame.ts` `frameLayout(…, wideOffset)`, `wideSlack`, `fitFrame` | `tests/domain/toy-macro-lens-wide.test.ts` | 확인 |
| REQ-001 / AC-002 | `EditorScreen.tsx` 끌기(`panHandlers`), '위치' 눈금, 안내 문구, `cropGuide` | `tests/presentation/toy-macro-lens-wide.test.tsx`, 시뮬레이터 T2·T3 | 확인 |
| REQ-001 / AC-003 | `skia-renderer.ts` `framePlan`·`drawFramed`, `EditorScreen` 다른 사진이면 0 | 렌더러·화면 테스트 | 확인 |
| REQ-002 / AC-004 | `preset.ts` 토이 3종·`NEW_PRESETS`, `recipe.ts` 9개, `PresetChip` `isNew` | 도메인·화면 테스트, 시뮬레이터 T4 | 확인 |
| REQ-002 / AC-005 | `film-shader.ts` 가장자리 흐림·필름 빛샘 | `film-shader.test.ts`(실제 SkSL 픽셀), 시뮬레이터 T5·T6 | 확인 |
| REQ-003 / AC-006·007 | `FocusPad.tsx`, `StepGauge.tsx`, `EditorScreen` 패드 자리와 좌표 환산 | 화면 테스트, 디자인 케이스, 시뮬레이터 T1 | 확인 |
| REQ-003 / AC-008 | `film-shader.ts` 초점 마스크, `makeBlurred`, 저장 경로 | 셰이더·렌더러 테스트 | 확인(접사를 켠 저장 파일은 시뮬레이터에서 열어 보지 않음) |
| REQ-004 / AC-009·010 | `film-shader.ts` ND·CPL·UV | 셰이더 테스트 | 확인 |
| REQ-004 / AC-011 | `EditorScreen` 렌즈 필터 조작 | 화면 테스트, 시뮬레이터 T7·T9 | 확인 |
| REQ-005 / AC-012 | `EditSummary.tsx`, `ORIGINAL_SETTINGS`, `matchesRecipe` | 화면·도메인 테스트, 시뮬레이터 T8 | 확인 |
| REQ-006 / AC-013 | 디자인 케이스(focus-pad, step-gauge, preset-chip new), `pnpm verify` | evidence: TASK-006 verify(22개 묶음 296개 통과), design-cases | 확인 |
| REQ-006 / AC-014 | — | 시뮬레이터 캡처 T1~T9 | 부분 확인(아래) |

## 발견과 처리

| ID | 내용 | 처리 |
| --- | --- | --- |
| R-1 | 접사 패드를 가로로 끌면 사진 쪽 가로 넘김이 손가락을 가져가 편집 내역으로 넘어갔다(시뮬레이터에서 발견). 응답자가 잡아도 이 구조에서는 스크롤이 막히지 않았다 | 패드가 떠 있거나 와이드 위치를 끄는 동안 `scrollEnabled`를 끔. 고친 뒤 시뮬레이터에서 패드 누르기로 초점이 옮겨지는 것 확인. 닫음 |
| R-2 | 화면 테스트의 가짜 미리보기가 렌더 중 바깥 변수를 바꿔 lint 실패 | 받은 값을 렌더 결과로 내보내 읽도록 바꿈. 닫음 |
| R-3 | 실행 기록의 작업 공간 루트가 `docs/plans`였다 | 다시 만들고 전부 재실행. 닫음 |

## 남은 한계(결함으로 확정하지 않음)
- R-1의 수정(가로 넘김 잠금)을 자동 테스트로는 확인하지 않았다. 시뮬레이터에서 끌기 대신 누르기로만 다시 확인했다.
- 16:9보다 넓은 사진의 좌우 끌기, 접사를 켠 상태의 저장 파일, 아이폰 실기기는 직접 보지 않았다.
- ND는 사진을 그대로 1~3스톱 어둡게 해 어두운 필름과 함께 쓰면 거의 검게 나온다. PRD대로이지만 쓰임새는 사용자 판단이 필요하다.
- 흐린 이미지는 사진마다 최근 두 가지 세기만 기억한다. 접사 단계를 빠르게 여러 번 바꾸면 단계마다 다시 만든다(긴 변 1600 이하 한 장).
