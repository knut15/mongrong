# 실행 기록 — 탭 디자인 다듬기

근거 원본: [tab-polish.execution.json](tab-polish.execution.json) · 브랜치 `feat/tab-polish`(`feat/toy-macro-lens-wide` 위)

## TASK-001 — 공통 컴포넌트
- `TabBar`(둥근 묶음·아이콘·작은 크기), `ToolButton`(타일, 켠 점, switch 종류), `PresetChip`(세로 썸네일에 이름 겹침), `IntensitySlider`·`StepGauge`(카드, 값 가운데, 이름 글자 없음, 부속 자리), `ShareButton`(새).
- 디자인 케이스 추가: tab-bar small, tool-button switch-on·switch-off, intensity-slider accessory, share-button enabled·loading·disabled.

## TASK-002 — 편집 화면 세 탭
- 탭 이름 Filter·Effect·Edit, 이펙트 탭을 타일 8개 + 선택된 타일의 카드로 재구성, 편집 카드의 되돌리기, 공유 아이콘 버튼.
- 기존 테스트 갱신: 탭 이름, 프레임 선택은 프레임 타일을 거침, 렌즈 필터 끄기 순서.
- 고친 테스트 결함: 이전 테스트의 `queryByRole('radiogroup', …)`는 항상 null이라 확인이 되지 않았다. 이름으로 찾도록 바꿨다.
- 밝은 테마 글자색 테스트는 대상을 프레임 선택 버튼으로 바꿨다(필름 칩 이름은 이제 사진 위 받침의 밝은 글자다).

## TASK-003 — 시뮬레이터 확인(AC-010)
iPhone 18 Pro 시뮬레이터 개발 빌드, 2026-11-20. 캡처를 직접 열어 시안과 대조했다.
- `docs/verify/P1-tab-filter.png`: 필름·레시피 작은 전환과 "19개", 세로 썸네일에 이름 겹침, 강도 카드에 70만 가운데.
- `docs/verify/P2-tab-effect.png`: 타일 한 줄(접사 켬·선택), 카드에 단계 6과 눈금.
- `docs/verify/P3-tab-edit.png`: 도구 타일(숫자 없음), 카드에 +12와 오른쪽 위 되돌리기.
- 세 화면에서 조작 카드와 아래 탭 줄 사이 간격이 같고, 글자가 잘리지 않는다. 공유 버튼은 원 세 개가 선으로 이어진 모양이다.
- 확인하지 못한 것: 밝은 테마, 큰 글자 설정, 아이폰 실기기, 레시피·프레임·ND·CPL 카드의 화면(테스트로만 확인).
- 시안과 다른 점: 눈금 양 끝을 흐리게 사라지게 하는 처리는 넣지 않았다(brief 비범위).

## 구현 뒤 사용자 요청으로 고친 것(2026-11-20)
- "게이지 영역을 작게 표시해. 높이를 줄이고 텍스트도 작게": 눈금 카드와 단계 게이지의 값 글자를 15로, 눈금 줄 높이를 32로 줄였다. 시뮬레이터에서 세 탭 확인.
- "접사모드일때 스와이프가 안되잖아. 그때는 인디케이터를 비활성하고 그 자리에 … 디스크립션": 접사 패드가 떠 있는 동안(접사 켬 + Effect 탭 + 사진 쪽) 페이지 점 자리에 "접사 편집 중에는 사진을 넘길 수 없어요"를 보여 준다. 높이는 페이지 점과 같다. 캡처 `docs/verify/P4-macro-swipe-note.png`.
