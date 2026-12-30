## Review (plan) 2026-12-31 03:44 answer-first-lines

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/status.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| PR 대기 때 하실 일과 이 창이 정해지지 않음, 필수가 아닌 검사의 실패를 놓침 (bugs-1, security-2) | 받음 | 기획서에 자주 있는 끝의 표를 넣고 완료 기준에 더함 |
| 실패한 PR에서 고치기로 이어지지 않음 (bugs-1) | 받음 | 줄에 브랜치를 넣고, 그 브랜치로 옮겨 실패 절차를 따른다고 7절에 적음 |
| `git.autoCommit` false일 때와 승인 대기, 멈춤의 첫 줄 (bugs-1) | 받음 | 같은 표와 완료 기준 |
| "잠깐 뒤 다시"에 끝이 없음 (bugs-1) | 받음 | 세 번까지, 넘으면 확인하지 못했다고 적음 |
| 압축과 `/clear` 뒤에도 `gh`를 부름 (bugs-1, 의견 tech) | 받음 | 새로 열거나 이어 열 때만 |
| 실패 판정이 두 벌 (bugs-1), 실패의 정의가 없음 (security-2) | 받음 | `scripts/pmx-session prs`와 함수 하나. 정의를 기획서와 완료 기준에 |
| 제목과 검사 이름은 바깥 글 (security-2, 의견 risk) | 받음 | 한 줄로, 길이와 수의 상한, 자료라는 말 |
| `gh`의 제한 시간을 분명히 (security-2) | 받음 | 5초, 강제로 끊음, 읽기 명령 하나 |
| 테스트가 자율 작업의 환경 변수를 물려받음 (security-2) | 받음 | 테스트가 `PMX_AUTO_*`를 지우고 hook을 띄움 |
| 글만 보는 항목 (bugs-1, security-2) | 받음 | 한계를 기획서에 적음. 실제 답은 사람이 볼 것으로 남김 |
| 처음부터 통과하는 단계가 있음 (security-2) | 받지 않음 | 항목마다 새 동작이 하나는 있어 red가 나고, 나머지는 지금 동작을 지키는 확인 |
| 충돌이나 머지를 기다리는 PR도 보일지 (bugs-1, security-2) | 받지 않음 | 의견 셋 모두 실패한 것만 보이라고 함. 문서에 볼 곳을 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 규칙을 `AGENTS.md`에만 두기 (bugs-1) | 그대로 감 | 사람이 단계 줄과 보고 절로 정함. 단계 줄에는 짧은 틀만 둠 |
| 로컬 verify 문장을 따로 떼기 (bugs-1) | 그대로 감 | 사람이 한 작업으로 정했고 바뀌는 문장이 적음 |

