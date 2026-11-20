# 구현 리뷰 — 탭 디자인 다듬기

- 기준: [brief](../prd/tab-polish.md), [계획](tab-polish.md), [실행 기록](tab-polish.execution.md) · 대상: 브랜치 `feat/tab-polish`(`feat/toy-macro-lens-wide` 위) · 2026-11-20
- 검토자: 구현한 세션이 직접 다시 읽었다(독립 리뷰 아님).

## 요구사항 대조

| REQ / AC | 코드 | 검증 근거 | 상태 |
| --- | --- | --- | --- |
| REQ-001 / AC-001 | `TabBar.tsx`, `EditorScreen.tsx` `TABS` | `tab-polish.test.tsx`, 디자인 케이스 tab-bar, 시뮬레이터 P1~P3 | 확인 |
| REQ-001 / AC-002 | `ShareButton.tsx`, `EditorScreen.tsx` 공유·저장 줄 | `tab-polish.test.tsx`, 디자인 케이스 share-button | 확인 |
| REQ-002 / AC-003 | `IntensitySlider.tsx`, `StepGauge.tsx`, `EditorScreen.tsx` `panel` 간격 | 디자인 케이스(이름 글자 없음, 값 표시), 시뮬레이터 P1~P3 | 확인 |
| REQ-003 / AC-004 | `PresetChip.tsx`, `EditorScreen.tsx` `filterHead` | `tab-polish.test.tsx`, 시뮬레이터 P1 | 확인(레시피 줄은 테스트로만) |
| REQ-004 / AC-005~007 | `EditorScreen.tsx` `EFFECT_TILES`·`pressEffect`·`effectCard`, `ToolButton.tsx` `kind` | `tab-polish.test.tsx`, 시뮬레이터 P2 | 확인(ND·CPL 카드 화면은 테스트로만) |
| REQ-005 / AC-008 | `EditorScreen.tsx` 편집 카드와 `accessory` | `tab-polish.test.tsx`, 시뮬레이터 P3 | 확인 |
| REQ-006 / AC-009 | 디자인 케이스, `pnpm verify` | TASK-003 verify·design-cases | 확인 |
| REQ-006 / AC-010 | — | 시뮬레이터 캡처 P1~P4 | 확인(어두운 테마만) |

## 발견과 처리

| ID | 내용 | 처리 |
| --- | --- | --- |
| R-1 | 이전 테스트의 `queryByRole('radiogroup', …)`가 항상 null이라 "ND 단계가 없다"는 확인이 빈 확인이었다 | 이름으로 찾도록 고침. 닫음 |
| R-2 | 필름 칩 이름이 사진 위 받침으로 올라가면서 밝은 테마 글자색 테스트의 대상이 맞지 않게 됐다 | 대상을 프레임 선택 버튼으로 바꾸고 칩 이름은 onScrim인지 확인. 닫음 |

## 남은 한계(결함으로 확정하지 않음)
- 밝은 테마, 큰 글자 설정, 아이폰 실기기에서는 보지 않았다.
- 편집 카드가 낮아져 되돌리기 버튼(44pt)이 카드 높이를 거의 채운다.
- 눈금 양 끝을 흐리게 사라지게 하는 시안의 장식은 넣지 않았다(brief 비범위).
- 공유 모양은 View로 그린 것이라 SF Symbol처럼 굵기 설정을 따르지 않는다.
