# CLAUDE.md

## 0. 이 프로젝트의 규칙

- 사진 한 장에 필름 느낌을 입히는 iOS 앱이다. 사진과 위치는 기기 안에서만 처리하고 어떤 서버에도 보내지 않는다. Android 는 아직 빌드해 보지 않았다.
- 스택은 Expo SDK 58, React Native 0.88.1, React 19.3, `expo-router`(화면 경로는 `src/app/`), 필름 효과는 `@shopify/react-native-skia` 셰이더(`src/infrastructure/render/film-shader.ts`)다. 버전 전체는 `README.md` 표에 있다.
- 패키지 매니저는 pnpm 11 이다. 의존성 링크 방식은 `pnpm-workspace.yaml` 의 `nodeLinker: hoisted` 로 정한다(pnpm 11 은 `.npmrc` 의 `node-linker` 를 읽지 않는다). `@sentry/cli`·`@parcel/watcher` 는 `allowBuilds` 에서 설치 스크립트를 끈다.
- 계층은 `src/domain` · `src/application` · `src/infrastructure` · `src/presentation` · `src/bootstrap` 이다. 경계 설정은 `architecture.config.cjs`, 디자인 토큰·컴포넌트 규칙은 `docs/design-contract.md` 와 `design.config.cjs` 에 있다.
- 문서 위치: 처음 PRD 는 `docs/prd/mongrong-v1.md`, 기능별 brief 는 `docs/prd/<기능>.md`, 계획·실행 기록·리뷰는 `docs/plans/<기능>.*`, 시뮬레이터 캡처는 `docs/verify/` 다.
- 첫 출시는 무료판이다. 숨긴 필름·프레임(`src/domain/edition.ts`의 `FREE_EDITION`)은 유료판에서 공개한다. 내역과 공개 방법은 `docs/editions.md`.
- `src/infrastructure/geo/atlas-data.ts`·`region-data.ts` 는 `scripts/build-geo-data.mjs`·`build-region-data.mjs` 가 만든 파일이다. 손으로 고치지 않고 스크립트를 고쳐 다시 만든다.
- Sentry DSN 은 `.env.local`(gitignore)의 `EXPO_PUBLIC_SENTRY_DSN` 에 둔다. 비우면 Sentry 가 꺼진다. 소스맵 업로드 토큰은 `.env.local` 이나 셸 환경 변수에만 둔다.
- `app.json` 의 권한 문구 같은 네이티브 설정을 바꾸면 `ios/` 를 지우고 `pnpm exec expo prebuild --platform ios` 로 다시 만든 뒤 빌드한다. `expo config` 출력만 보고 반영됐다고 판단하지 않는다.

- ponytail: 사용 — 프로젝트 범위 플러그인(`.claude/settings.json`), 2026-11-20 설치
- typescript-any: 차단 — lint 오류(`eslint.no-any.mjs`), tsconfig strict
- ci: GitHub Actions — `.github/workflows/verify.yml`(`pnpm verify`, release push·모든 PR). 필수 check 아님. 원격 실행 확인함(2026-11-20, PR #2)
- commit-msg: 강제 — `.githooks/commit-msg`(`타입: 변경 내용`, 타입 feat·fix·docs·style·refactor·test·chore, scope 없음). `pnpm install`의 `prepare`가 훅 경로를 켠다
- 브랜치: `release`가 배포 브랜치다. 작업은 `release`에서 브랜치를 따서 하고 PR로 합친다. merge는 사용자가 한다

### 명령

| 목적 | 명령 |
| --- | --- |
| 개발 서버 / iOS 개발 빌드 | `pnpm start` / `pnpm ios` |
| 아키텍처 검사 | `pnpm arch:check` |
| lint | `pnpm lint` (경고 0개) |
| 타입 검사 | `pnpm typecheck`, 코어 계층만 `pnpm typecheck:core` |
| 위 네 가지 한 번에 | `pnpm check` |
| check + 전체 테스트(CI와 같음) | `pnpm verify` |
| 전체 테스트 | `pnpm test:ci` |
| 계층별 테스트 | `pnpm exec jest --ci tests/domain` (application·infrastructure·presentation 도 같은 형식) |
| 디자인 케이스 | `pnpm exec jest --ci tests/design --json --outputFile=.design-report.json && node scripts/check-design-report.mjs .design-report.json` |

---

> 아래는 [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) 의 `CLAUDE.md` 원문이다 (커밋 `2c60614`).

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.
