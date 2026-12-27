## Review (code) 2026-12-27 20:33 suite-time-limit

Reviewers: 2 (size normal, range default, risky: scripts/lib/verify/checks.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent | replaced Codex subscription: codex exit 1: Error: thread/start: thread/start failed: error creating thread: failed to l … it status: 71: sandbox-exec: execvp() of '~/.local/bin/codex' failed: Operation not permitted (code -32603) |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| Stop hook은 20분 그대로 (bugs-1, fresh-2) | 후속 작업 | 전부터 있던 한계이고 pmaster에서는 CI가 판정해 돌지 않음. 승인받은 범위 밖의 설정이라 intent에 적고 T-211로 남김 |
| how-it-works 문서 3개가 검사 20분이라고 말함 (bugs-1, fresh-2) | 받아들임 | 세 언어 모두 40분으로 고침 |
| 5분 멈춤 기준의 기본값을 시험하지 않음 (fresh-2) | 거절 | 이번에 바꾸지 않은 값. 상수를 그대로 다시 적는 테스트가 될 뿐임 |
| auto-check-logs도 실제 시간 2초를 잼 (bugs-1, fresh-2) | 받아들임 | 같은 까닭으로 전체 테스트가 실패할 수 있어 CPU 시간으로 바꿈 |
| 시간 테스트 개수를 정확히 셈 (fresh-2) | 받아들임 | 하나 늘어도 깨지지 않게 "이상"으로 바꿈 |
| side-by-side 테스트의 낡은 주석 (bugs-1) | 받아들임 | 그때의 제한이었다고 고침 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 40분은 전체 테스트에만, 나머지는 20분 | keep | 승인받은 기준이 모든 검사이고, 연결 프로젝트의 느린 테스트도 같은 문제를 겪음 |
| 전체 테스트를 여러 검사로 나누기 | keep | 컴퓨터가 이미 가득 차 있어 나눠도 총 시간은 줄지 않음. 다시 40분에 가까워지면 테스트가 하는 일을 줄이는 작업을 제안함 |

