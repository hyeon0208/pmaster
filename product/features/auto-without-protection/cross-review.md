## Review (plan) 2026-12-25 11:27 auto-without-protection

Reviewers: 2 (size normal, range default, risky: 자율 작업의 병합 조건과 main push를 막는 규칙을 바꿈)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent | replaced Codex subscription: codex exit 1: ERROR: You’ve hit your usage limit. Upgrade to Pro (https://chatgpt.com/explore/pro), visit https://chatgpt.com/settings/usage to purchase more credits or try again at Dec 27th, 2026 8:1 |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| PR 필수나 필수 CI가 빠진 규칙이 표에 없음 (bugs-1, fresh-2) | 받음 | `protectionBody(false)`가 그 경우. 두 줄을 따로 판정 |
| 정해진 검사가 하나만 있으면 통과함 (bugs-1, fresh-2) | 일부 받음 | 처음에는 ✗로 받았으나 사용자가 너무 빡빡하다고 함(2026-12-25). `?`로 알리고, CI만으로 판정하지 않으면 고정 검사가 대신 확인함 |
| 필수 CI가 없는 규칙이 ✗를 피함 (bugs-1) | 해당 없음 | ✗ 조건을 없앰 |
| 기다릴 이름이 0개면 아무 검사나 통과 (fresh-2) | 받지 않음 | 고정 검사가 VERIFIED여야 병합함. 완료 기준의 단계로 확인 |
| 이름을 시작할 때 고정 (fresh-2) | 받음 | 기준이 도중에 약해지지 않음 |
| main CI도 같은 틈 (bugs-1, fresh-2) | 받음 | PR의 CI를 기다리지 않기로 해(사용자 결정 2026-12-25) main의 CI가 실패를 잡는 곳이 됨. 완료 기준 main-ci-by-name |
| 붙여 넣을 명령의 내용 (bugs-1, fresh-2) | 받음 | `github.mjs`의 규칙을 그대로 씀. fast면 사람의 push를 막지 않음 |
| 두 API의 답이 다름 (bugs-1) | 받음 | 찾으면 ✓, 못 찾고 하나라도 못 읽으면 확인하지 못함 |
| pre-push를 독립된 방어로 적음 (bugs-1, fresh-2) | 받음 | `core.hooksPath`가 상대 경로라 맞음. 남는 위험에 적음 |
| 되돌리기 어려운 결정이 있음, ADR과 문서 (fresh-2) | 받음 | ADR 0019의 문장은 그대로 맞음(모든 검사가 통과해야 함은 바뀌지 않음) |
| 시작 로그 (fresh-2) | 받음 | no-rule-report에 넣음 |
| 이미 통과하는 단계, 이름이 맞는 테스트가 없어도 0 (fresh-2) | 받음 | 항목마다 지금 실패하는 단계를 둠. 이름 접두사는 구현 때 지킴 |
| 병합하지 않은 커밋을 보고서에 (bugs-1) | 받음, 사람 확인 | 승인 요청에 적음 |
| prepare가 git push --dry-run (fresh-2) | 받지 않음 | T-093이 먼저 확인할 일로 적어 둠 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 강화를 먼저, 완화를 나중에 두 단계로 | keep | 한 작업으로 하되 강화 커밋을 먼저 둠 |
| GitHub의 답을 그대로 보이기 | change now | 모르는 답은 그대로 보임. 요금제 제한은 사용자가 구분을 요청함 |
| not-pushed-yet을 T-146으로 | keep | 같은 줄을 고침 |

