# Codex에서 pmaster 기본 흐름 쓰기 (codex-basic-flow) intent

- 종류: 기능 (TASKS.md T-069)

## 한 장 요약

- 무엇·누구: Codex CLI를 쓰는 사람이 pmaster 프로젝트를 Codex로 열어도 기획 → 구현 → 검증 → 리뷰를 Claude Code에서와 같은 규칙과 검사로 함
- 성공 기준: 사람이 pmaster의 hook을 신뢰한 프로젝트에서, Codex가 부르는 도구(셸, `apply_patch`, MCP)가 guard·기획 승인·문서 읽기 검사를 거치고, 검증 없이 끝내지 못하고, 리뷰의 기본 검토자가 Codex이고, 로그인된 Claude는 사람이 켠 뒤에만 한 자리를 맡음 (`acceptance.json` 8개). 신뢰하지 않았으면 Codex가 hook을 건너뛰므로 막지 못하고, `scripts/verify`가 그것을 알아채 거절하고 git hook과 CI가 남음
- 결정표: 아래 "결정"
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: Claude로 코드를 보내는 것. 사람이 자기 터미널에서 켠 뒤에만 보냄

## 무엇

1. `.codex/hooks.json`: Codex가 여는 프로젝트 hook. 세션 시작, 요청, 도구 앞뒤, 끝내기에 pmaster의 검사를 부른다.
2. `scripts/lib/codex/`: Codex의 입력을 지금 있는 검사(guard, plan-gate, docs-guard)가 아는 꼴로 바꾸는 얇은 층. 검사 규칙은 복사하지 않는다.
3. `.agents/skills/pmx-run/`(Codex가 스킬을 찾는 곳)과 `.codex/agents/judge.toml`: 본문은 `.claude/`의 것을 읽으라고만 한다.
4. `.claude/skills/pmx-run/codex.md`: 스킬이 말하는 Claude Code 도구(AskUserQuestion, Agent, Read)를 Codex에서는 무엇으로 하는지, 샌드박스 때문에 허락을 받아야 하는 명령.
5. 리뷰: Codex에서 열면 "Claude sub-agent" 자리를 Codex 하위 에이전트가 맡고, 사람이 켰으면 로그인된 Claude가 한 자리를 맡는다. 답하지 못하면 Codex가 맡고, 까닭을 검토 기록의 배정표에 비밀 값을 가린 한 줄로 남긴다.
6. 사람만 하는 명령(`pmx-config`, 업데이트 반영, 커밋해도 되는 `.env`)은 Codex 안에서도 거절한다.
7. `pmx-init`, `pmx-init --adopt`, `pmx-update`가 이 파일들을 프로젝트에 넣는다. 프로젝트가 자기 `.codex/hooks.json`을 가지고 있으면 새로 연결할 때는 거절하고, 업데이트할 때는 다른 pmaster 파일처럼 사람이 고른다(기본은 프로젝트 것). 프로젝트 것을 두면 Codex에서는 pmaster의 검사가 돌지 않는다고 알린다.

## 왜

지금 hook, 스킬, 하위 에이전트가 모두 Claude Code의 설정에만 있어서, Codex로 열면 `AGENTS.md`의 글만 남고 막는 것이 하나도 없다.

## 먼저 시험한 것 (codex-cli 0.163.0, macOS, 모델 대신 이 컴퓨터의 가짜 서버)

| 물음 | 결과 |
|---|---|
| 프로젝트 hook이 도나 | `.codex/hooks.json`이 돈다. 사람이 신뢰하지 않은 hook은 `codex exec`에서 **아무 말 없이 건너뛴다** |
| 종료 코드 2 | 명령을 막고 이유를 모델에게 준다 |
| hook이 다른 코드로 끝나거나 시간을 넘김 | **명령이 실행된다**. 설정의 `onFailure: "block"`은 이 버전에서 듣지 않는다 |
| `permissionDecision: "ask"` | hook이 "Failed"가 되고 **명령이 실행된다** |
| 끝내기의 `decision: "block"` | 이유를 받고 계속 일한다 |
| 파일 수정 | `apply_patch` 하나. `tool_input.command`에 패치 글 |
| 셸 | `Bash`로 오고 `tool_input.command`에 명령. **`workdir`는 hook 입력에 없고** 대화 기록에는 이미 적혀 있다(호출 번호가 hook의 `tool_use_id`와 같음) |
| 열어 둔 셸에 글자 보내기(`write_stdin`) | hook을 거치지 않는다. `tty: true`로 연 셸에만 보낼 수 있다 |
| 대화 압축 | 기록에 `compacted` 줄이 남는다 |
| 도구를 부르는 꼴 | 모델마다 다르다. 0.163.0에 든 모델 11개 가운데 10개는 `exec` 도구의 JavaScript 안에서 부른다(`code_mode_only`). 그때 hook의 호출 번호는 기록에 아직 없고 스크립트의 글만 있다(2026-12-30 검토에서 나와 다시 시험함) |
| 읽기 도구 | 없다. 셸(`cat`, `sed`)로 읽는다 |
| 샌드박스(workspace-write) | `.git`, `.codex`, `.agents`에 쓰지 못하고, 네트워크와 로컬 포트 열기가 막힌다. `.claude`에는 쓸 수 있다 |
| 스킬 | `.agents/skills/`를 읽는다. `disable-model-invocation`은 모른다 |
| 하위 에이전트 | `spawn_agent`가 있고 `.codex/agents/*.toml`의 역할을 안다. 하위 에이전트의 도구도 hook을 거치고 자기 대화 기록을 가진다 |
| Codex 안이라는 표시 | 모든 명령에 `CODEX_THREAD_ID`가 있다. 샌드박스 밖에서도 같다 |
| 사람에게 묻는 도구 | 계획 모드에서만 있다 |

## 범위 밖

- Codex에서 자율 작업(`/pmx-auto`) 시작하기, 병렬 세션 열기(`pmx-session open`), `/pmx-start`·`/pmx-adopt`·`/pmx-update` 진행
- Codex 데스크톱 앱과 IDE 확장의 확인, Gemini CLI 등 다른 CLI

## 용어

없음

## 결정

- "물어보기"가 필요한 보호 파일 수정: Codex에서는 막고, 패치를 만들어 사람이 `git apply`로 넣게 한다. Codex가 "ask"를 무시하고 실행하기 때문이다.
- 문서 읽기 검사: Codex의 대화 기록에서 그 문서를 읽은 셸 명령의 출력을 지금 파일과 줄로 견준다. 기록을 읽지 못하면 이 검사만 막지 않고 AI와 사람에게 알린다(Claude Code와 같음, ADR 0003). guard와 기획 승인은 판정하지 못하면 막는다.
- 셸 안의 `apply_patch`와 `tty: true`로 연 셸: 막는다. hook이 거기에 들어가는 내용을 볼 수 없다.
- 작업 폴더: 호출 번호로 대화 기록에서 `workdir`를 찾는다. 스크립트에서 부른 것이면 스크립트의 글에서 찾는다. 찾지 못하거나 값 그대로 적혀 있지 않으면 막는다.
- hook이 죽거나 늦으면 막히게: `.codex/hooks.json`의 도구 앞 명령은 어떤 실패든 종료 코드 2로 바꾼다. 검사는 따로 띄워, Codex의 제한(60초)보다 먼저(45초) 끊고 막는다.
- `.codex/`와 pmaster의 `.agents/` 스킬 보호: 보호 표의 행으로 막는다. 자율 작업은 `.github/`를 바꿀 수 없으므로 pmaster 저장소의 CODEOWNERS 두 줄은 사람이 할 작업으로 남긴다(T-253).
- 확인한 버전: codex-cli 0.163.0. hook 입력의 꼴이 달라져 판정하지 못하면 막는다.
- 사람의 답(Claude에게 보내도 되는지): 사람이 자기 터미널에서 `scripts/pmx-config reviewer`를 쳐서 답한다. Codex에는 답을 받는 hook이 없고, AI가 대신 답하면 안 된다. T-069는 "묻는 후보"라고 했지만, 창에서 묻고 AI가 적으면 AI가 스스로 켤 수 있어 칠 명령을 한 번 알려 주는 것으로 한다. 답은 지금 쓰는 `~/.config/pmaster/config.json`에 Codex에 대한 답과 따로 둔다. 답하기 전에 무엇이 어디로 가는지, 사용량이 어디서 나가는지 보여 준다. 구독이 아니라 API 요금으로 로그인돼 있으면 부르지 않는다. 결정 기록을 새로 쓴다(ADR 0021을 넓힘).
- hook이 꺼져 있을 때: `AGENTS.md`가 "`pmaster stage:` 줄이 안 보이면 파일을 바꾸지 말고 사람에게 `/hooks`에서 신뢰하라고 하라"고 말한다. hook이 돈 세션에는 흔적을 남기고, `scripts/verify`와 `scripts/land`는 Codex 안에서 그 흔적이 없으면 거절한다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- `.agents/skills/`에는 `pmx-run`만 (추정): 나머지는 지금도 경로로 읽는다. Codex는 꺼 둔 스킬 표시를 몰라 다 넣으면 목록만 길어짐
- `$pmx-status` (추정): `/`로 시작하는 모르는 명령은 Codex가 받지 않으므로 `$`도 받음
- Claude 검토자도 여럿 가운데 한 자리만, 코드 리뷰의 문제 찾기 자리는 아님 (추정): Codex 검토자와 같은 규칙

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 코드를 Anthropic으로 보내기: 선택지 <로그인돼 있으면 바로 / 사람이 켠 뒤에만>, 고른 것 <사람이 켠 뒤에만>, 이유 <보낸 코드는 되돌릴 수 없음, ADR 0021과 같음>, 바꿀 때 비용 <작음>, 확인: 자율 작업, 2026-12-30
