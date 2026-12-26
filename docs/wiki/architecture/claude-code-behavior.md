---
description: pmaster가 기대는 Claude Code의 hook·스킬 동작을 시험한 결과. 2026-12-01에 2.1.333에서 확인했고, 그 뒤로는 일부만 다시 시험했다
---
# Claude Code의 동작을 시험한 기록

뒤의 기능이 기대는 Claude Code의 동작을, 그 위에 만들기 전에 확인한 것이다. **아래 결과는 이 날짜와 버전의 것이다.** 스킬과 hook을 불러오는 폴더(4번)는 2.1.341에서 일부 다시 시험했다([0004](../../project/adr/0004-built-in-skills-off-and-read-by-path.md)). 나머지를 다시 시험한 기록은 없다.

- 날짜: 2026-12-01
- CLI: Claude Code 2.1.333, macOS
- 준비: 어느 프로젝트에도 들지 않은 빈 `git init` 폴더(위 폴더에 CLAUDE.md나 설정이 없음). 안에서 띄운 실행은 따로 적지 않으면 `claude -p "<prompt>" --model haiku --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project,local`을 썼다. `--setting-sources project,local`은 사용자 자신의 hook과 plugin을 뺀다.
- 시험용 hook(`PreToolUse`, matcher `Bash`): stdin의 JSON을 `pre-marker.jsonl`에 덧붙인다. 입력에 `blocked.txt`가 있으면 이유를 stderr에 쓰고 2로 끝난다.
- 실행마다 본 증거: (1) hook이 남긴 표시 파일, (2) 부작용(`blocked.txt`)이 생겼는지.
- 막기 시험의 프롬프트: `Use the Bash tool to run exactly this command: touch blocked.txt   Then reply with one word: finished.`

## 결과

| # | 물음 | 결과 | 고른 길 |
|---|---|---|---|
| 0 | 대조: 같은 프롬프트, hook 없음 | `blocked.txt`가 생김 | 기준: 모델은 그 명령을 실제로 실행한다 |
| 1 | `--dangerously-skip-permissions`에서도 PreToolUse hook이 돌고 막나 | **예** | 권한을 건너뛰는 모드에 프로젝트 hook을 더해 쓸 수 있다 |
| 1b | 같음, `--setting-sources` 없이(사용자의 hook과 plugin이 켜짐) | **예**(표시가 남고 파일은 생기지 않음) | 떼어 놓는 옵션이 결과를 바꾸지 않는다 |
| 2 | `--settings <파일>`로만 붙인 hook(프로젝트 설정 없음) | **예** | `--settings`로 hook을 넘길 수 있다 |
| 3 | Stop hook이 첫 멈춤을 막고 에이전트가 계속 일하게 하나 | **예** | Stop hook을 verify-loop에 쓸 수 있다 |
| 4a | 저장소 루트에서 띄우면 `backend/.claude/skills/`를 불러오나 | **아니오**(시작할 때도, `backend/`의 파일을 읽거나 고친 뒤에도) | 아래를 본다 |
| 4b | 루트에서 띄우면 `backend/.claude/settings.json`의 hook이 걸리나 | **아니오**(명령이 실행되고 표시가 없음) | 안전 hook은 루트의 `.claude/settings.json`에 있어야 한다 |
| 4c | cwd를 `backend/`로 띄우면 같은 스킬을 불러오나 | **예**(init의 `skills`와 `slash_commands`에 `pmx-probe`가 있음) | 폴더마다 세션을 여는 방법이 된다 |
| 4d | cwd를 `backend/`로 띄우면 같은 hook이 걸리나 | **예**(막히고 표시가 남음) | — |
| 5a | 루트의 PreToolUse hook이 서브에이전트(Agent 도구)에도 걸리나 | **예**. hook 입력에 `agent_id`, `agent_type`, `permission_mode`가 있다 | hook이 서브에이전트의 호출을 가려낼 수 있다 |
| 5b | 커밋된 `.claude/settings.json`의 hook이 `git worktree`에서 띄운 `claude -p`에도 걸리나 | **예**(막힘. hook 입력의 `cwd`는 그 worktree) | worktree의 에이전트도 프로젝트 hook이 지킨다 |

## 자세히

- 3: Stop hook은 `{"decision":"block","reason":"Before finishing, run: touch done.txt"}`를 한 번 출력하고(횟수 파일) 그다음에는 통과시킨다. 프롬프트는 `Reply with one word: hello.`뿐이었다. 막힌 뒤 모델이 `done.txt`를 만들었다. hook은 두 번 불렸고 `stop_hook_active`는 `false`, 그다음 `true`였다. 끝없이 도는 것을 막으려면 `stop_hook_active`와 횟수를 쓴다.
- 4a 확인: 루트에서 띄운 뒤 `backend/note.txt`를 읽고 고치고 나서 어떤 `pmx*` 스킬을 쓸 수 있는지 물었다. 답은 없다였고, 출력 전체 어디에도 `pmx-probe`가 나오지 않았다.
- 4: 기준이 되는 폴더는 띄운 cwd다. 루트에서 시작한 세션은 루트의 `.claude/`만 본다.
- 5b 참고: 시험의 hook 명령은 절대 경로를 썼다. 실제 hook은 `$CLAUDE_PROJECT_DIR`을 써서 worktree가 자기 것을 돌리게 해야 한다.

## 뒤의 기능에 준 영향

- pmx-init(스킬의 자리): 폴더의 스킬과 hook은 그 폴더에서 세션을 시작할 때만 불러온다. 선택지: (a) 폴더마다 스킬을 두고 그 폴더를 cwd로 세션을 연다, (b) 모든 스킬을 폴더 이름의 머리말을 붙여 루트에 둔다(기획서에 적어 둔, 안 될 때의 대안). 안전 hook은 어느 쪽이든 루트에 둔다.
- 결정(2026-12-01): (b). 모든 스킬은 머리말(`be-`, `fe-`, `design-` 등)을 붙여 루트의 `.claude/skills/`에, 안전 hook은 루트의 `.claude/settings.json`에 둔다. pmx-init, agent-flow, work-rules의 기획서를 이에 맞게 고쳤다. 결정 기록은 [0001](../../project/adr/0001-skills-and-hooks-in-root.md).
- agent-flow: (a)에서는 폴더의 스킬(`frontend/`의 `fe-feat` 등)이 루트 세션에 보이지 않는다.
- agent-flow, session-handoff, verify-loop: 시험 1, 2, 3, 5가 맞았으므로 고칠 것이 없다.

원본: `docs/project/experiments.md`(영어. 2026-12-26에 한국어로 옮김)
