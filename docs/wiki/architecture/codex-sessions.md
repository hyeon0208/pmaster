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
  R -->|셸| W["대화 기록과 스크립트에서 작업 폴더를 찾음"]
  R -->|apply_patch| P["바뀌는 파일마다 Edit 하나로"]
  R -->|MCP| G
  R -->|모르는 것| X[막음]
  W -->|못 찾음, tty, 모르는 셸| X
  W --> G["guard, 기획 승인, 문서 읽기"]
  P --> G
  G -->|하나라도 걸림| X
  G -->|모두 통과| O[실행]
  H -->|45초 안에 끝나지 않음| X
  H -. 흔적 .-> V["scripts/verify, scripts/land: 새 흔적이 없으면 거절"]
```

## Codex가 다르게 하는 것

| Codex | 그래서 |
|---|---|
| 신뢰하지 않은 hook을 말없이 건너뜀. 파일이 바뀌면 다시 신뢰해야 함 | 흔적으로 알아챔(아래). `.codex/hooks.json`은 되도록 바꾸지 않음 |
| 2가 아닌 코드로 끝나거나 시간을 넘긴 hook 뒤의 명령은 실행됨 | 도구 앞의 명령은 어떤 실패든 2로 바꿈. `hook.mjs`는 검사(`events.mjs`)를 따로 띄우고, Codex가 주는 시간(60초)의 4분의 3이 지나면 끊고 막음 |
| hook의 "묻기"를 실패로 보고 실행함 | 물어야 하는 수정은 막고, 패치를 `.pmaster/patches/`에 써서 사람에게 부탁하게 함 |
| 셸의 작업 폴더가 hook 입력에 없음 | 대화 기록에서 읽음(아래, `record.mjs`의 `shellCalls`) |
| hook마다 따로 신뢰함 | 도구 앞의 hook만 흔적을 남김(아래) |
| 읽기 도구가 없음 | 셸 출력에서 문서의 줄을 찾음(아래) |
| 하위 에이전트마다 대화 기록이 따로임 | 하위 에이전트도 읽어야 하는 문서를 스스로 읽음 |
| 모든 명령에 `CODEX_THREAD_ID`가 있음 | `CLAUDECODE`처럼 AI가 친 명령을 아는 표시로 씀(`git-config.mjs`의 `isAgentSession`) |

## 도구를 부르는 두 가지 꼴

codex-cli 0.163.0에 든 모델 11개 가운데 10개는 셸과 패치를 직접 부르지 않고, `exec` 도구에 넘긴 JavaScript 안에서 부른다(`await tools.exec_command({ cmd, workdir })`, 모델 목록의 `code_mode_only`). hook은 두 꼴 모두 같은 이름(`Bash`, `apply_patch`)으로 오지만 대화 기록이 다르다.

| | 직접 부름 (`gpt-5.5`) | 스크립트에서 부름 (나머지) |
|---|---|---|
| 기록에 남는 것 | hook의 호출 번호가 붙은 줄에 명령과 `workdir` | 스크립트의 글만. hook의 호출 번호는 명령이 끝난 뒤에야 나옴 |
| 작업 폴더 | 그 줄의 `workdir` | 스크립트의 글(`script.mjs`). 아직 끝나지 않은 스크립트의 호출 가운데 이 명령일 수 있는 것을 모두 봄 |
| 문서를 읽은 것 | 명령의 출력 | 스크립트가 `text(…)`로 보인 것만. 결과를 통째로 보인 JSON과 `wait`로 나중에 받은 것도 읽음 |

- 스크립트는 셸을 바로 부르고 `workdir`, `shell`, `tty`를 값 그대로 적어야 읽힌다. 명령(`cmd`)은 만들어도 된다. 변수에 담은 폴더, 펼친 객체, 다른 이름에 담은 도구가 있으면 막고, 어떻게 적는지 말한다. `}` 바로 뒤의 `/`는 나눗셈인지 정규식인지 알 수 없어 막는다. 나머지 JavaScript는 폴더와 상관없으므로 막지 않는다. 실수를 잡는 것이라, 일부러 숨긴 호출은 못 볼 수 있다.
- 스크립트가 끝난 때(`record.mjs`의 `runningScripts`): 자기 출력이 나오면 끝난 것이다. 사람이 끊은 것처럼 다른 말이 나와도 같다. 출력 없이 턴이 바뀌어도 끝난 것이다. `Script running with cell ID N`이면 뒤에서 계속 도는 것이고, 그 셀을 기다린 `wait`가 끝났다고 할 때까지 돈다.
- 뒤에서 도는 스크립트를 읽을 수 없으면 셸 명령을 막고, 그 셀을 `wait`의 `terminate: true`로 끝내라고 말한다. 그러면 세션을 새로 열지 않아도 된다.
- 폴더가 여럿일 수 있으면 폴더마다 판정하고, 하나라도 걸리면 막는다.

## 문서를 읽었는지 (`record.mjs`의 `docsRead`)

- 문서의 이름이 든 셸 명령이나 스크립트의 출력에 지금 파일의 줄이 모두, 이어진 채로 있으면 읽은 것이다. 나눠 읽어도 합쳐서 본다.
- 자기 패치로 바꾼 줄은(기록의 `FileChange` 줄) 다시 읽지 않아도 된다. 다른 쪽에서 바뀐 줄은 다시 읽어야 한다.
- 대화가 압축되면(`compacted` 줄) 그 앞의 읽기는 세지 않는다.
- 기록을 읽지 못하면 이 검사만 막지 않고 AI와 사람에게 알린다. 다른 검사는 막는다.

## hook이 돈 흔적 (`trace.mjs`)

도구 앞의 hook(PreToolUse)이 부를 때마다 모든 worktree가 함께 쓰는 git 폴더의 `pmaster/codex/<세션>`을 새로 쓴다. `scripts/verify`를 치는 것도 도구 호출이라, 검사가 켜져 있으면 바로 앞에 새 흔적이 있다. 세션 시작이나 단계 줄의 hook은 남기지 않는다. Codex가 hook마다 따로 신뢰하므로, 그것들이 돌아도 검사가 켜졌다는 뜻이 아니다.

`scripts/verify`와 `scripts/land`는 `CODEX_THREAD_ID`가 있는데 흔적이 없거나, 한 시간이 지났거나, 그 뒤 `.codex/hooks.json`이 바뀌었으면 2로 끝나고 `/hooks`에서 신뢰하라고 한다. `CLAUDECODE`도 있으면 Claude Code 세션으로 보고 묻지 않는다(`isCodexSession`). 사람이 명령을 허락하는 데 한 시간이 넘게 걸렸으면 다시 치면 된다. 프로젝트가 자기 `.codex/hooks.json`을 쓰는 때도 같다. 실수를 알아채는 것이지 증명이 아니다.

## 보호

- `.codex/`(어느 폴더든, ⚠)와 `.agents/skills/pmx-*`는 [보호 표](protected-approval.md)의 행이다. Claude Code에서는 허락 창으로 묻고, Codex에서는 막는다. 자율 작업의 리더도 `.codex/`는 바꿀 수 없다.
- Codex의 대화 기록은 어디서나, Codex의 설정 파일(신뢰가 적힌 곳)은 Codex 세션에서 막는다. 사람이 신뢰한 hook 없이 Codex를 새로 띄우는 명령도 막는다.
- 새 프로젝트와 연결한 프로젝트의 `.github/CODEOWNERS`에는 두 줄이 들어간다. pmaster 저장소의 것에는 아직 없다. 자율 작업이 `.github/`를 바꿀 수 없어 사람이 넣는다(T-253).
- 셸에서는 이름이 적힌 `.env` 파일을 읽고 쓰는 것을 막는다(`env-files.mjs`의 `envShellBlock`): 바로 여는 명령, 찾아서 여는 `find`, 이름을 넘겨받아 여는 명령, 이름만 말하는 것이 아닌 git 명령, 폴더 전체 검색. 걸린 낱말을 이유에 적는다. 따옴표 안의 글(`awk`, `jq`, `curl -d`의 JSON)은 한 낱말로 보며, `grep`, `jq`, `sed`, `awk`의 첫 인자는 파일이 아니라 패턴이나 프로그램으로 본다.

## 리뷰

- `CODEX_THREAD_ID`가 있고 `CLAUDECODE`가 없으면 `scripts/review`의 기본 자리는 Codex 하위 에이전트다(`review/main.mjs`의 `HOSTS`). 코드 안의 이름은 어느 쪽이든 `claude`다.
- 사람이 `scripts/pmx-config reviewer`로 켰으면 로그인된 Claude가 한 자리를 맡는다(`claude-reviewer.mjs`). 켜지 않았고 구독이 로그인돼 있으면 프로젝트마다 한 번 알린다. 답은 `~/.config/pmaster/config.json`의 `subscriptionReviewers`에 있다. 읽지 못하면 답이 없는 것으로 보고 보내지 않는다.
- 자율 작업에서는 이 답을 보지 않는다.

## 한계

- 셸이 실행하는 스크립트 안의 일은 Claude Code에서처럼 보지 못한다. 다른 언어로 적은 코드와, 실행해야 정해지는 이름도 같다. `.env` 검사도 마찬가지다.
- 시간을 넘긴 검사는 pmaster가 먼저 끊고 막지만, 끊는 쪽까지 멈추면(컴퓨터가 거의 멈춘 때) Codex가 명령을 실행한다. Codex에 이것을 막는 설정은 없다. 그때는 git hook과 CI가 본다.
- `git commit`, `scripts/verify`, `scripts/review`는 Codex의 샌드박스 밖에서 돌려야 한다. AI가 허락을 구한다.
- Codex는 `AGENTS.md`를 32 KiB에서 자른다. pmaster의 것은 그 아래지만(테스트가 봄), 연결한 프로젝트의 `AGENTS.md`에 pmaster의 묶음을 더한 길이는 보지 않는다.
- 세션 시작의 문서 목록은 길면 Codex가 가운데를 자른다. 읽어야 하는 문서는 막힐 때 이름이 나온다.
- 세션 시작의 중복 스킬 안내는 Claude Code에 깔린 스킬을 센다.

## 확인한 것과 확인하지 않은 것

- 확인(2026-12-30, macOS의 codex-cli 0.163.0, 이 컴퓨터의 가짜 모델 서버): 도구를 부르는 두 꼴 모두에서 hook의 실행, 막기, 문서 읽은 뒤의 수정, 흔적. 직접 부르는 꼴에서 신뢰하지 않은 때의 거절. 스크립트 꼴에서 끝나지 않는 검사가 명령을 막는 것. `terminate: true`로 끝낸 스크립트와 없는 셀을 기다린 때에 기록에 남는 말.
- 처음에는 직접 부르는 꼴로만 확인했고, 그때의 코드는 스크립트 꼴에서 모든 셸 명령을 막았다. Codex나 모델이 바뀌면 두 꼴을 다시 본다.
- 하지 않음: 사람이 끊은 스크립트가 기록에 남기는 꼴(실행 파일에 든 글로만 앎), 실제 모델이 스스로 적은 스크립트가 얼마나 자주 막히는지, 실제 모델을 쓰는 세션, `/hooks` 화면에서 신뢰하기, 실제 Claude를 부르는 리뷰, Linux와 Windows, Codex 데스크톱 앱과 IDE 확장, 다른 버전.

원본: `product/features/codex-basic-flow/`의 기획서와 진행 기록
