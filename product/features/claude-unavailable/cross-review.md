## Review (plan) 2026-12-31 04:51 claude-unavailable

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/auto/claude.mjs)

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
| 429가 한도와 과부하 두 규칙에 걸림 (bugs-1, security-2) | 고침 | 한도를 먼저 본다고 적음. 한도 판정은 지금 그대로 |
| "그동안 답을 받음"의 기간과 범위 (bugs-1, security-2) | 고침 | 마지막으로 쉬기 시작한 뒤, 실행의 어느 세션이든, 도착한 때에 셈. 로그인의 답은 그 세션의 것 |
| 진전이 있으면 쉬는 간격을 처음으로 (bugs-1) | 받지 않음 | `claude`가 이미 스스로 열 번 다시 하므로 한 세션에서 열 번 쌓이는 일은 드물고, 다 써도 그 작업은 끝에 새 세션으로 한 번 더 함. 상한을 둘로 나누는 값이 없음 |
| 멈추면 멀쩡한 세션도 끊김 (bugs-1) | 적음 | 로그인은 이 컴퓨터가 함께 쓰고, 끊긴 세션은 재개하면 이어짐 |
| 오판을 막는 기준이 없음, 종류별 검사가 부족함 (bugs-1, security-2) | 고침 | 기준 밖의 테스트로 둠: 지금도 통과하는 것이라 기준의 실패 확인을 할 수 없음 |
| 쉬는 시간을 값으로 검사 (bugs-1, security-2) | 고침 | `overload-rests`, `login-once-goes-on` |
| 오류 모양이 추정임 (bugs-1) | 고침 | 가짜 `claude`는 2026-12-26 기록의 모양과 글을 씀. 실제 출력 줄은 확인 못 함으로 적음 |
| 로그에 남길 것 (bugs-1) | 고침 | 종류, 다시 하는 시각, 작업. `claude`의 글은 싣지 않음 |
| 검토자의 주간 한도 (bugs-1) | 범위 밖으로 적음 | 이 작업의 문제가 아님 |
| 로그인 뒤 저절로 이어 하기 (bugs-1) | 받지 않음 | 멈추고 재개하는 길이 이미 있고 작업의 말도 그것임 |
| `login-once-goes-on`이 지금도 통과할 수 있음 (security-2) | 고침 | 쉰 기록과 시간을 단언함 |
| 보류 이유와 시도에도 오류 글이 들어감 (security-2) | 고침 | 정해진 문장만 쓰고 이메일이 없는지 검사함 |
| 끝까지 쉰 검토자를 다시 띄움, 최종 점검의 결과 (security-2) | 고침 | 다시 하지 않음. 최종 점검은 하지 못함으로 적음 |
| "알림은 한 번"은 줄 선 작업이 있으면 틀림 (security-2) | 고침 | 실행의 알림이 한 번이라고 적음 |
| 줄 선 작업을 남길지 (bugs-1, security-2) | 지금처럼 | 승인된 기준이라 사람이 정함. 둘 다 이번에는 그대로 두자고 함 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 로그인 정지만 먼저 내고 과부하 쉬기는 나눔 (bugs-1) | keep | 맡은 작업이 둘을 함께 말하고, 같은 자리의 같은 고리임 |

