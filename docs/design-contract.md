# MONGRONG 디자인 계약

## 플랫폼과 설정

- 대상: React Native(Expo SDK 58), iOS 우선. Android는 v1에서 화면을 확인하지 않는다(PRD A-2).
- 검사 설정: [design.config.cjs](../design.config.cjs). 이 문서와 설정이 다르면 설정을 이 문서에 맞춘다.

## 목적과 원본

- 핵심 작업은 사진 한 장에 필름 느낌을 입혀 저장하는 것이다(PRD F-1). 화면에서 가장 큰 자리는 사진 미리보기이고, 조작부(프리셋·강도·효과·저장)는 그 아래에 둔다.
- 디자인 원본은 따로 없다. 방향(어두운 필름 카메라 바디 위에 사진, 강조색은 날짜 각인의 주황)은 2026-11-18 제안이었고, 2026-11-20 사용자 요청으로 기본 테마(몽롱)의 강조색을 라벤더 `#B9A5F7`(그 위 글자 `#1B1530`)로 바꿨다. 사진에 찍히는 날짜 각인은 주황 그대로다.

## 토큰

- 원본: [src/presentation/theme/tokens.ts](../src/presentation/theme/tokens.ts). 간격(`space`), 반경(`radius`), 글자(`font`), 선 두께(`line`), 터치 크기(`touch`).
- 색: [src/presentation/theme/palettes.ts](../src/presentation/theme/palettes.ts)의 테마 6개(기본 몽롱, 2026-11-18 themes). 모든 테마는 같은 키를 갖고, 컴포넌트·화면은 `useThemedStyles`·`usePalette`로 지금 테마의 색을 쓴다. 강조색은 쓰임새별 키를 쓴다: 선·테두리 `accent`(3:1), 글자 `accentText`(4.5:1), 채운 버튼 `accentFill` + 위 글자 `onAccent`(4.5:1). 대비는 `tests/presentation/themes.test.ts`가 테마마다 검사한다.
- 토큰을 써야 하는 속성: 색·배경·테두리색·글자 크기·글꼴·굵기·줄 높이·자간·margin*·padding*·gap·반경·테두리 두께·그림자색·zIndex.
- literal 허용: `0`, `'auto'`, `'transparent'`, `'100%'`, 그리고 토큰을 써서 계산한 값. `flex`, `opacity`, 레이아웃 정렬 값은 토큰 대상이 아니다.
- 사용자가 테마를 고른다(밝은 테마 2개 포함). 시스템 다크 모드는 따르지 않는다. 상태 막대 글자색은 테마의 `dark`로 정한다.

## 컴포넌트

- 위치: `src/presentation/components` (`index.ts`로 공개). `Button`(primary·ghost·disabled·loading), `Toggle`(switch), `IntensitySlider`(0~100, 숫자 함께 표시), `PresetChip`(selected), `Notice`(info·error·permission). 편집 화면용(2026-11-18 추가): `TabBar`(탭 목록, 선택 상태), `ToolButton`(SF Symbol 아이콘·이름·조정됨 점, selected), `HoldToCompare`(사진을 누르는 동안 원본과 "원본" 표시, 스크린리더는 활성화로 원본↔보정 전환, selected) — 2026-11-19 `CompareButton`·`CompareSlider`를 대체. `IconButton`(아이콘 하나, 44pt 원형, 접근성 이름 필수, disabled) — 2026-11-18 추가. `Toast`(잠깐 떴다 2.5초 뒤 사라짐, 터치를 막지 않음, 상태 메시지로 읽힘) — 2026-11-19 추가. `PageDots`(넘기는 페이지 위치 점, 버튼 폭 24pt + 좌우 hitSlop으로 44pt, selected)·`DotMap`(찍은 곳 주변 점 지도, 육지 점·강조색 위치 점(멀수록 작게), 지도 위 반투명 정보 레이어(scrim·onScrim, 장소 15 굵게·나머지 12): 행정동 또는 가까운 도시 이름, 촬영 시각·설정, 다른 렌즈, 데이터 출처, 위치 없음 안내) — 2026-11-19 photo-map·photo-info 추가. `ChoiceGroup`(여럿 중 하나 고르기, 묶음 이름 + 같은 폭 버튼 한 줄, radiogroup·radio·checked, 선택은 accent 테두리·selectedTint·accentText 굵게) — 2026-11-20 edit-info-frames 프레임 선택용 추가. `FocusPad`(사진 위에 겹치는 접사 초점 패드: 점 격자, 흰 점과 가로·세로 점선(onScrim, 불투명도 점선 0.3·흰 점 안 0.1·흰 점 0.4·둘레 링 0.2), 끌거나 누른 자리를 초점으로, 손을 떼고 1.5초 뒤 옅어짐, 스크린리더는 조절 요소와 왼쪽·오른쪽·위·아래 동작)·`StepGauge`(− 눈금 + 로 단계 고르기, 눈금 위를 좌우로 끌거나 눌러도 선택, 켜진 칸 accent, 양 끝 버튼 44pt, 스크린리더는 조절 요소) — 2026-11-20 toy-macro-lens-wide 접사용 추가. `PresetChip`의 `isNew`는 새 필름에 '새' 표시(accentFill·onAccent)를 붙인다. 2026-11-20 tab-polish로 모양을 바꿨다: `TabBar`는 둥근 묶음(surface·border) 안에서 고른 칸만 surfaceRaised로 띄우고 아이콘(고른 칸 accent)을 둘 수 있으며, `size="small"`은 내용 폭만 차지하는 전환(hitSlop으로 44pt). `ToolButton`은 둥근 사각 타일(56pt)이고 고른 타일은 accent 테두리·selectedTint, 바뀐·켠 상태는 오른쪽 위 accent 점, `kind="switch"`는 켜고 끄는 효과(switch·checked). `PresetChip`은 세로로 긴 썸네일(68×88pt)에 이름을 아래쪽 scrim 받침 위 onScrim 글자로 겹친다. `IntensitySlider`·`StepGauge`는 카드(surface·border, 반경 18) 안에 값 숫자만 가운데에 두고 이름 글자는 화면에 두지 않는다(스크린리더 이름은 유지). `ShareButton`은 원 세 개가 선으로 이어진 공유 모양을 그린 둥근 버튼(50pt, busy·disabled)이다. 아이콘은 SF Symbol만 쓴다는 규칙의 예외는 이 공유 모양 하나다. `ColorSwatch`(원형 색 버튼, 보이는 원 32pt에 hitSlop으로 터치 44pt, 가운데 한 글자 W·B, radio·checked, 선택은 accent 테두리·미선택은 border hairline; 원·글자 색은 테마와 무관한 `frameSwatch` 토큰) — 2026-11-27 frame-strip 와이드 배경 선택용 추가. 알리기만 하는 메시지(저장 완료, 카메라 없음)는 `Toast`, 버튼이 있는 안내(권한·실패)는 누를 시간을 보장하도록 `Notice`를 쓴다. 아이콘은 `expo-symbols`의 SF Symbol만 쓴다(iOS).
- 화면에서 `react-native`의 `Button`·`TouchableOpacity`·`TouchableHighlight`·`Pressable`·`Switch`, `@react-native-community/slider`를 직접 쓰지 않는다(ESLint가 막는다).
- 필름 미리보기(Skia Canvas)는 화면 전용이라 공통 컴포넌트로 만들지 않는다.

## 화면과 상태

| 대상 | 핵심 작업 | 상태 | 확인 |
| --- | --- | --- | --- |
| 첫 화면 `src/app/index.tsx` | [사진 고르기] | 기본, 불러오는 중, 권한 거부(Notice permission + [설정 열기]), 실패(Notice error) | 화면 테스트, 시뮬레이터 캡처 |
| 편집 화면 `src/app/edit.tsx` | 아래 탭 [필터·이펙트·편집]으로 프리셋·강도, 효과, 편집 도구 조절. 위 막대에서 다른 사진·촬영·테마, 사진을 누르고 있으면 원본, 사진을 왼쪽으로 밀면 편집 내역(흐린 사진 위 바뀐 값), 한 번 더 밀면 점 지도와 촬영 정보(페이지 점 3개로도 이동), 아래에서 공유·저장 | 사진 미리보기, 탭 3개, 프리셋 16개 중 선택, 강도 0·50·100, 효과 켬·끔, 프레임(없음·카메라·와이드), 편집 도구 선택·조정·되돌리기, 원본 보는 중(누르는 동안), 지도 페이지(위치 있음·없음), 저장 중(loading), 저장 완료(토스트), 권한 거부, 실패 | 화면 테스트, 시뮬레이터 캡처 |

- 기기: iPhone 18 Pro 시뮬레이터, 기본 글자와 가장 큰 글자(`content_size extra-extra-large`).
- 긴 한글은 버튼·안내 문구에서 두 줄로 넘어가도 잘리지 않아야 한다.

## 접근성

- 목표 WCAG 2.2 AA. 터치 영역 최소 44pt(`touch.min`).
- 모든 눌리는 요소에 역할과 이름이 있다. 프리셋은 `selected`, 효과는 `checked`, 강도는 `accessibilityValue`(min·max·now)로 상태를 알린다.
- 오류·권한 안내는 `alert`(assertive), 저장 완료는 `status`(polite)로 읽힌다.
- VoiceOver 읽기 순서는 자동 검사가 보장하지 않으므로 시뮬레이터에서 직접 확인할 항목으로 남긴다.

## 명령과 완료 조건

- 정적: `pnpm lint`(토큰·컴포넌트·아키텍처 규칙 포함), `pnpm typecheck`.
- 상태 케이스: `pnpm exec jest --ci tests/design --json --outputFile=.design-report.json && node scripts/check-design-report.mjs .design-report.json` — design.config.cjs의 48개 케이스가 모두 한 번씩 첫 시도에 통과해야 한다.
- 화면: 캡처를 `docs/verify/`에 두고 직접 열어 확인한다. 기준 이미지 비교는 v1에서 하지 않는다.
