## Review (plan) 2026-12-28 02:10 stop-hook-slow-verify

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/stop-hook.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent | replaced Codex subscription: codex exit 1: Error: thread/start: thread/start failed: error creating thread: failed to l … it status: 71: sandbox-exec: execvp() of '~/.local/bin/codex' failed: Operation not permitted (code -32603) |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 도는 중에 바뀐 내용이 VERIFIED로 남음 (bugs-1, security-2) | 받아들임 | 시작과 끝의 해시가 같을 때만 적음. 기준에도 넣음 |
| 배경 명령도 10분에 끊기고, 기다리려고 턴을 끝내면 hook이 또 돎 (bugs-1, security-2) | 받아들임 | 알리는 글에 명령, 제한 시간, 기다리는 법을 적고 시험함 |
| 자율 작업에서 고정 복사본을 구별할 방법이 없음 (bugs-1, security-2) | 받아들임 | 판정한 verify의 위치를 적고, 글에 고정 복사본의 경로를 적음. 흉내는 한계로 적음 |
| 비교 기준을 `GITHUB_BASE_REF`로도 바꿀 수 있음 (security-2) | 받아들임 | merge-base를 적고 hook이 구한 것과 견줌. `--base`를 따로 막을 필요가 없어짐 |
| 해시 실패, 옛 형식, 깨진 파일 (security-2) | 받아들임 | verify를 돌림 |
| 19분의 시작점, SIGTERM만으로는 부족함 (bugs-1, security-2) | 받아들임 | hook 시작부터 재고, `verify/limited.mjs`로 자손까지 끝냄 |
| 하위 프로젝트의 자리, 기능 이름 (bugs-1) | 받아들임 | 하위 프로젝트의 상태 폴더를 읽음. 모든 기능의 progress.md를 빼므로 이름은 상관없음 |
| 허락 기록에 시간 초과와 돌던 검사 (bugs-1) | 받아들임 | 실제 실패와 구별됨 |
| 무시 파일만 바뀐 경우 (bugs-1, security-2) | 한계로 적음 | 판정 에이전트와 `scripts/land`가 다시 돌림 |
| 재사용을 되돌리기 어려운 결정으로 적고 ADR을 남김 (bugs-1) | 거절 | 조건 하나를 빼면 되돌아가고 옮길 데이터가 없음. how-it-works에 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 같은 내용의 verify가 이미 돌면 새로 띄우지 않고 기다림 | keep | 끊은 뒤 기록을 한 번 더 보면 배경의 결과가 인정됨. 도는 verify를 찾는 코드를 더하지 않음 |
| hook이 verify를 떼어 놓고 다음 멈춤에서 이어 기다림 | keep | 세션이 끝난 뒤 남는 프로세스를 관리해야 함 |

