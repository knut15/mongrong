# Brief — 필름 이름을 영문 표현으로

- 문서 상태: 검토 가능 · 구현 계획 준비도: 준비됨 · 작성일 2026-11-27
- 근거: 사용자 요청(2026-11-27) "필터 이름을 좀 바꾸고싶어. AM7 → 다른 앱에서 쓰는 거니까 사용하지 말고, 이런 느낌으로 스타일 있게". 사용자 결정: 짧은 영문 표현, 필름 전체, '몽롱'은 앱 이름이라 유지.
- 현재(코드 확인): 필름 이름은 `src/domain/preset.ts`의 `FILM_PRESETS` `name`이다(한글). id는 저장·레시피 연결에 쓰이므로 바꾸지 않는다.

## 범위
- 포함: 필름 19개 중 18개의 표시 이름(몽롱 제외).
- 비범위: 필름 id, 효과 값, 순서, 레시피 이름(예: "복숭아빛 아침"), 편집 항목 이름(예: 조절의 "바랜").

## 요구사항

### REQ-001 — 새 이름
| id | 지금 | 새 이름 |
| --- | --- | --- |
| mongrong | 몽롱 | 몽롱(유지) |
| dawn | 새벽 | Blue Hour |
| morning | 아침 | Milk Light |
| afternoon | 오후 | Honey Noon |
| sunset | 석양 | Low Sun |
| night | 밤 | Neon Night |
| spring | 봄 | Petal |
| summer | 여름 | Salt Air |
| autumn | 가을 | Amber |
| winter | 겨울 | Frost |
| cafe | 카페 | Latte |
| food | 음식 | Table |
| japan | 일본 | Soft Tokyo |
| sea | 바다 | Seaside |
| mono | 흑백 | Silver |
| faded | 바랜 | Old Print |
| toyColor | 토이 컬러 | Toy Pop |
| toyMono | 토이 흑백 | Toy Grey |
| toyCross | 토이 크로스 | Toy Cross |

## 수용 기준

| ID | 조건 | 기대 결과 | 검증 |
| --- | --- | --- | --- |
| AC-001 | `FILM_PRESETS` 이름 순서 | 위 표의 새 이름 순서와 같고 id·순서는 그대로 | 도메인 테스트 |
| AC-002 | 편집 화면 필름 목록 | 새 이름으로 "<이름> 필름" 버튼이 있고 눌러 고를 수 있다 | 화면 테스트 |
