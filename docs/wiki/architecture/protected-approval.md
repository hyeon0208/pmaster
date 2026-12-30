---
description: AI가 보호 파일을 고칠 때 Claude Code 허락 창으로 묻는 법, 늘 막는 것, 보호 경로의 표와 ⚠ 목록
paths:
  - scripts/lib/protected-ask.mjs
  - scripts/lib/protected-paths.mjs
---
# 보호 파일 변경 허락 창

AI가 보호 소스 파일(`scripts/`, `.claude/`, `.codex/`, `.agents/skills/pmx-*`, `.github/`, `.githooks/`, `workflow.*.json`, lint·아키텍처 규칙)을 Edit·Write·MultiEdit로 고치면, guard는 막는 대신 Claude Code 허락 창을 띄우게 한다(PreToolUse `ask`). 창에는 Claude Code가 그 호출의 실제 diff를 보이고, guard는 경로·새 파일 여부·⚠(검사 장치 자체를 바꿀 때)를 `docsLanguage`로 붙인다. 승인 기록은 없다. 파일이 여러 개면 파일마다 창이 뜨고, AI가 쓴 글은 창에 넣지 않는다. 왜 이렇게 했는지와 버린 방법은 [guard에 관한 결정](../decisions/guard.md), `docs/adr/0007-protected-edits-asked-in-claude-code-prompt.md`.

## 흐름

```mermaid
flowchart TD
  A[AI: 쉬운 말 요약을 대화에 쓰고 Edit/Write] --> G{"guard decide → protected-ask"}
  B[AI: Bash·MCP로 보호 경로] --> X[막음]
  G -->|보호 경로 아님| OK[그대로 허락]
  G -->|자율 작업, 링크·제어 문자 경로, .git·.pmaster/state·증거| X
  G -->|모드가 default·auto 아님, 또는 사람이 있는 터미널 세션 아님| D["막음: 모드 이름 + ! git apply 안내"]
  G -->|통과| K["ask + systemMessage: 경로, 새 파일, ⚠"]
  K --> P{Claude Code 허락 창: diff}
  P -->|Yes| Y[적용]
  P -->|No| N[적용 안 함]
```

## 규칙

| 조건 | 결과 |
|---|---|
| 도구가 Edit·Write·MultiEdit, 경로 하나 | 아래로 |
| NotebookEdit, MCP 쓰기, Bash(`git apply`, 리디렉션, `cp` …) | 막음(기존 규칙) |
| Codex 세션 | 막음, 패치를 쓰고 사람에게 부탁하라는 안내([Codex로 연 세션](codex-sessions.md)) |
| `PMX_AUTO_RUN`(자율 작업) | 기존 자율 작업 규칙 그대로 |
| 절대 경로가 정규형이 아님(`..`), 링크를 거침, 제어·방향·폭 없는 문자 | 막음 |
| `.git/`, `.pmaster/state/`, 검사 증거 폴더, 자율 작업 기록 | 막음 |
| `permission_mode`가 `default`·`auto`가 아님(`acceptEdits`·없음 포함; acceptEdits는 창이 뜨는지 문서로 확인되지 않음) | 막음, `! git apply` 안내 |
| 사람이 있는 터미널 세션이 아님(`attended()`: `CLAUDE_CODE_ENTRYPOINT=cli`, `CLAUDE_CODE_SESSION_ATTENDED=1`; SDK·`-p`·`--permission-prompt-tool`) | 막음, `! git apply` 안내 |
| 그 밖의 보호 파일 | `ask` |

`pmx-update` 반영(`scripts/pmx-update … --yes <지문>`)은 이 창으로 묻지 않는다. Claude Code 안(CLAUDECODE)에서는 업데이트 스크립트가 스스로 거절하고, 사람이 Claude Code 밖 터미널에서 실행한다. 업데이트 준비 worktree(`<프로젝트>-pmx-update-<버전>`)의 보호 경로는 자율 작업이 아닐 때도 이 checkout의 보호 경로처럼 다루고, 그곳의 git은 읽기·add·commit·push·fetch만 연다. 자세히는 [새 버전 가져오기의 안전장치](pmx-update-safety.md), 왜는 `docs/adr/0011-update-applied-in-persons-terminal.md`.

보호 경로는 `scripts/lib/protected-paths.mjs`의 표 하나에 있다. 행마다 `ask: false`(묻지 않고 늘 막음: `.git`, `.pmaster/state/`, 검사 증거)와 `core: true`(⚠), CODEOWNERS glob인 `owners`(git에 없는 `ask: false` 행만 빼고 모두; `needs`는 그 줄이 필요한 부분: 화면 `frontend`, 서버 `backend`. 폴더 이름은 설치기가 안다)를 적는다. `.github/CODEOWNERS`의 경로 줄은 `guard.mjs`가 이 `owners`를 표 순서대로 겹치지 않게 모아 만든다(연결한 프로젝트만 `/scripts/` 대신 `/scripts/lib/`와 pmaster 스크립트별 줄). `acceptance.json`은 `guard: false` 행이다: 사람이 검토하지만 guard가 막지 않는다. 어느 경로가 보호되는지는 행의 정규식이 아니라 `protectedRow`·`isProtectedRel`로 묻는다(`top`·`adopted`·`guard`의 뜻이 거기에 있음). 한 경로에 여러 행이 맞으면, 하나라도 `ask: false`면 막고 하나라도 `core`면 ⚠를 붙인다.

⚠ 목록: `.claude/settings*.json`, `.claude/agents/`, `.codex/`, `.githooks/`, `.github/`, `workflow.*.json`, `.gitleaks.toml`·`.gitleaksignore`, `scripts/verify`·`audit-run`·`land`, `scripts/check-*`, ⚠ 모듈을 실행하는 최상위 스크립트(`prove-check`·`mistakes`·`pmx-auto`·`cross-review`·`pmx-init`·`pmx-update`·`doctor`·`dev-up`)와 verify 직전에 같은 작업 폴더에서 도는 `worktree-deps`, `scripts/lib/verify/`·`audit/`·`auto/`·`codex/`·`update/`·`install/`(새 버전 반영 엔진), `eslint.config.*`, 그리고 hook(`.claude/settings.json`, `.codex/hooks.json`)·git hook·위 검사 스크립트가 불러오는 `scripts/lib/` 파일 전부(guard·protected-paths·protected-ask·apps·design-canvas·env-files·land·pr-body·stop-hook·git-config·docs-guard·plan-gate·prove-check·mistakes·active-record·skills-hook·stage-line·status·status-command·task-records·task-state·state-file·docs-index·transcript-lines·cross-review·gradle-versions·json-schema·review/lineup·review/change·review/patch·review/subscription·review/claude-reviewer). 검사가 불러오거나 실행하는 파일에 ⚠가 빠지면 `scripts/test/codeowners.test.mjs`의 `core-closure` 테스트들이 실패한다(import, 실행하는 `.mjs` 경로, `path.join(<scripts>, "이름")`으로 실행하는 스크립트를 디스크에서 따라감; acceptance `core-closure`). `scripts/test/protected-table.test.mjs`의 `closure-by-running`은 같은 입구를 임시 복사본에서 한 번씩 실제로 돌려 Node가 불러온 모듈과 `env bash`로 실행한 스크립트를 기록하고(`scripts/test/loaded-files.mjs`), 그 파일에 모두 ⚠가 있는지 본다. 복사본에는 작은 작업 하나와 변경 하나가 있어 verify와 Stop hook이 실제로 검사를 돌린다. 입구마다 종료 코드와 일을 한 흔적도 본다. 잘되면 아무것도 출력하지 않는 입구는 파일 하나를 망가뜨려 한 번 더 돌린다. 입구를 새로 더하면 그 테스트의 `ENTRIES`에 꼭 불러오는 모듈(`loads`)과 흔적(`did`)을 적는다.

연결한(adopted) 프로젝트에서 guard가 표 밖 이유로 보호하는 최상위 `scripts/` 파일(`.gitleaks.toml`이 `[extend]`로 읽는 파일)도 묻는다: 창의 판정은 설정 없이 표만 본다.

## 한계

- guard를 거치지 않는 보호 파일 변경은 막지 못한다(기존 구멍). CODEOWNERS·CI가 잡는다.
- pmaster 저장소의 `.github/CODEOWNERS`에는 `/.codex/`와 `/.agents/skills/pmx-*/` 줄이 아직 없다. 사람이 넣는다(T-253). 그때까지 `codeowners.test.mjs`가 돌 때마다 이 일을 말하고, 줄을 넣으면 실패해서 테스트의 예외(`waiting`)를 빼게 한다.
- 하위 폴더의 `.claude/`·`.codex/`·`.githooks/`는 guard가 막지만 CODEOWNERS는 맨 위의 것만 덮는다(이 저장소에는 그런 파일이 없음).
- 사람이 설치한 PermissionRequest hook·mod는 창에 대신 답할 수 있다. 그런 hook이 생기는 것은 guard가 지키는 범위 밖이다.
- 창에는 `permissionDecisionReason`이 보이지 않았다(2026-12-16 실제 세션). 그래서 같은 글을 `systemMessage`로도 낸다.
- `core-closure`는 소스 글에서 경로를 찾아 계산한 경로를 놓치고, `closure-by-running`은 입구를 한 번 돌려 그때 가지 않은 갈래와 `sh`나 셸의 절대 경로로 실행한 스크립트를 놓친다. 계산한 경로가 가지 않은 갈래에 있으면 둘 다 놓친다.
- 대소문자만 다른 경로는 실제 철자(`realpathSync.native`)와 달라 막는다.
- 쉬운 말 요약은 AI가 대화에 쓴 글이다. 창에는 실제 diff와 guard 글만 있다. 약화를 작은 변경 여러 개로 나눠 승인받는 것은 ⚠로만 돕는다.

## 확인하지 않은 것

- 창에 보이지 않은 `permissionDecisionReason` 대신 내는 `systemMessage`가 보이는지는 사람 확인 작업에서 본다.
- "다시 묻지 않기"·허용 규칙이 hook의 `ask`를 건너뛰는지는 아직 사람이 확인하지 않았다(T-023). 건너뛰면 설계로 돌아간다.
- auto 모드의 묻기에 분류기가 답하지 않는지, mod가 창을 건너뛰지 않는지는 코드로 확인할 수 없어 사람 확인(T-023)에서 본다.

원본: `docs/topics/protected-approval.md`(2026-12-26에 옮김), `product/features/protected-approve/`, `product/features/protected-table/`의 기획서와 검토 기록(커밋 976190bd, 2026-12-30에 옮김)
