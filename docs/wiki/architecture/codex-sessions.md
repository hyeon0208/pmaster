---
description: Codex로 연 세션에서 pmaster의 검사가 도는 법: hook이 Codex의 호출을 읽는 법, 막는 것, hook이 돈 흔적, 검토자, 확인하지 않은 것
paths:
  - .codex/**
  - .agents/**
  - scripts/lib/codex/**
  - scripts/lib/review/claude-reviewer.mjs
  - .claude/skills/pmx-run/codex.md
---
# Codex로 연 세션

Codex CLI로 프로젝트를 열어도 기획, 구현, 검증, 리뷰가 Claude Code에서와 같은 검사를 거친다. 규칙은 한 벌이고(`guard.mjs`, `plan-gate.mjs`, `docs-guard.mjs`, `stop-hook.mjs`, `stage-line.mjs`), Codex용 코드는 입력을 바꾸기만 한다. 왜: [0067](../../adr/0067-codex-runs-the-same-checks.md).

## 흐름

```mermaid
flowchart TD
  T["사람이 /hooks에서 .codex/hooks.json을 신뢰"] --> C[Codex의 도구 호출]
  C --> H["scripts/lib/codex/hook.mjs"]
  H --> R{무엇인가}
  R -->|셸| W["대화 기록에서 작업 폴더를 찾음"]
  R -->|apply_patch| P["바뀌는 파일마다 Edit 하나로"]
  R -->|MCP| G
  R -->|모르는 것| X[막음]
  W -->|못 찾음, tty, 모르는 셸| X
  W --> G["guard, 기획 승인, 문서 읽기"]
  P --> G
  G -->|하나라도 걸림| X
  G -->|모두 통과| O[실행]
  H -. 흔적 .-> V["scripts/verify, scripts/land: 흔적이 없으면 거절"]
```

## Codex가 다르게 하는 것

| Codex | 그래서 |
|---|---|
| 신뢰하지 않은 hook을 말없이 건너뜀. 파일이 바뀌면 다시 신뢰해야 함 | 흔적으로 알아챔(아래). `.codex/hooks.json`은 되도록 바꾸지 않음 |
| 2가 아닌 코드로 끝나거나 시간을 넘긴 hook 뒤의 명령은 실행됨 | 도구 앞의 명령은 어떤 실패든 2로 바꾸고, 제한을 60초로 둠 |
| hook의 "묻기"를 실패로 보고 실행함 | 물어야 하는 수정은 막고, 패치를 `.pmaster/patches/`에 써서 사람에게 부탁하게 함 |
| 셸의 작업 폴더가 hook 입력에 없음 | 대화 기록에서 같은 호출 번호의 줄을 읽음(`record.mjs`의 `shellCall`) |
| 읽기 도구가 없음 | 셸 출력에서 문서의 줄을 찾음(아래) |
| 하위 에이전트마다 대화 기록이 따로임 | 하위 에이전트도 읽어야 하는 문서를 스스로 읽음 |
| 모든 명령에 `CODEX_THREAD_ID`가 있음 | `CLAUDECODE`처럼 AI가 친 명령을 아는 표시로 씀(`git-config.mjs`의 `isAgentSession`) |

## 문서를 읽었는지 (`record.mjs`의 `docsRead`)

- 문서의 이름이 든 셸 명령의 출력에 지금 파일의 줄이 모두, 이어진 채로 있으면 읽은 것이다. 나눠 읽어도 합쳐서 본다.
- 자기 패치로 바꾼 줄은 다시 읽지 않아도 된다. 다른 쪽에서 바뀐 줄은 다시 읽어야 한다.
- 대화가 압축되면(`compacted` 줄) 그 앞의 읽기는 세지 않는다.
- 기록을 읽지 못하면 이 검사만 막지 않고 AI와 사람에게 알린다. 다른 검사는 막는다.

## hook이 돈 흔적 (`trace.mjs`)

모든 hook이 모든 worktree가 함께 쓰는 git 폴더의 `pmaster/codex/<세션>`을 남긴다. `scripts/verify`와 `scripts/land`는 `CODEX_THREAD_ID`가 있는데 그 파일이 없으면 2로 끝나고 `/hooks`에서 신뢰하라고 한다. 프로젝트가 자기 `.codex/hooks.json`을 쓰는 때도 같다. 실수를 알아채는 것이지 증명이 아니다.

## 보호

- `.codex/`(어느 폴더든), `.agents/skills/pmx-*`, Codex의 대화 기록은 guard가 따로 둔 규칙으로 막는다(`guard.mjs`의 `CODEX_SETUP`). Codex 세션에서는 Codex의 설정 파일(신뢰가 적힌 곳)도 막는다.
- 보호 표에는 없어서 `.github/CODEOWNERS`의 줄이 없고, 업데이트 미리보기가 `.codex/hooks.json`의 변경을 ⚠로 세지 않는다(T-253).

## 리뷰

- `CODEX_THREAD_ID`가 있고 `CLAUDECODE`가 없으면 `scripts/review`의 기본 자리는 Codex 하위 에이전트다(`review/main.mjs`의 `HOSTS`). 코드 안의 이름은 어느 쪽이든 `claude`다.
- 사람이 `scripts/pmx-config reviewer`로 켰으면 로그인된 Claude가 한 자리를 맡는다(`claude-reviewer.mjs`). 켜지 않았고 구독이 로그인돼 있으면 프로젝트마다 한 번 알린다. 답은 `~/.config/pmaster/config.json`의 `subscriptionReviewers`에 있다. 읽지 못하면 답이 없는 것으로 보고 보내지 않는다.
- 자율 작업에서는 이 답을 보지 않는다.

## 한계

- 셸이 실행하는 스크립트 안의 일은 Claude Code에서처럼 보지 못한다.
- `git commit`, `scripts/verify`, `scripts/review`는 Codex의 샌드박스 밖에서 돌려야 한다. AI가 허락을 구한다.
- Codex는 `AGENTS.md`를 32 KiB에서 자른다. pmaster의 것은 그 아래지만(테스트가 봄), 연결한 프로젝트의 `AGENTS.md`에 pmaster의 묶음을 더한 길이는 보지 않는다.
- 세션 시작의 문서 목록은 길면 Codex가 가운데를 자른다. 읽어야 하는 문서는 막힐 때 이름이 나온다.
- 세션 시작의 중복 스킬 안내는 Claude Code에 깔린 스킬을 센다.

## 확인한 것과 확인하지 않은 것

- 확인: macOS의 codex-cli 0.163.0과 이 컴퓨터의 가짜 모델 서버로 hook의 실행, 막기, 문서 읽은 뒤의 수정, 흔적, 신뢰하지 않은 때의 거절을 보았다(2026-12-30).
- 하지 않음: 실제 모델을 쓰는 세션, `/hooks` 화면에서 신뢰하기, 실제 Claude를 부르는 리뷰, Linux와 Windows, Codex 데스크톱 앱과 IDE 확장, 다른 버전.

원본: `product/features/codex-basic-flow/`의 기획서와 진행 기록
