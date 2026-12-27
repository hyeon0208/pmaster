## Review (plan) 2026-12-27 09:59 frozen-settings-writable

Reviewers: 1 (size tiny, range 1 from the autonomous run's start screen, risky: scripts/lib/auto/main.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, security, fresh, goal, structure, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

Not used (every seat is Claude's): Codex subscription

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 폴더였거나 지워진 설정은 검사용 커밋에 들지 않음 (bugs-1) | 고치지 않고 intent의 "범위 밖"에 적음 | 지워진 경우는 전부터 그랬고, verify와 audit은 폴더의 파일을 읽음. 이 버그의 원인과 다름 |
| 링크 시험은 쓰기까지 봐야 고치기 전에 실패함 (bugs-1) | 받아들임 | 파일·링크·폴더마다 권한 비트와 실제 쓰기를 함께 봄 |
| `package.json` 줄은 TASKS.md에 아직 없음 (bugs-1) | 받아들임 | T-202로 적음. 이번에는 고치지 않음 |
| 뒤의 검사가 바뀐 설정을 읽는 범위를 좁혀 적기 (bugs-1) | 받아들임 | intent의 "고침"에 어느 검사인지 적음 |
| 대안: `cpSync` 뒤 `chmod` (bugs-1, fresh) | 지금 계획을 유지 | 의견 셋과 검토자가 같은 결론. 그 자리가 폴더일 때도 됨 |

