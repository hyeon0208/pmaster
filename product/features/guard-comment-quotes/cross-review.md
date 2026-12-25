## Review (plan) 2026-12-26 05:13 guard-comment-quotes

Reviewers: 1 (size normal, range 1 from the autonomous run's start screen)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

Not used (more models than seats): Codex subscription

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 성공 기준은 "어떤 주석이든"인데 `(#don't`는 놓침 (bugs-1) | 받음 | 명령이 시작되는 자리의 괄호에서는 빈칸 없이도 주석으로 보게 바꿈. `then (#don't`는 한계로 적음 |
| `guard-substitution-end`의 "고치기 전: 통과"가 대부분 맞지 않음 (bugs-1) | 받음 | 실제로 통과하는 꼴을 설명에 적고 표를 고침 |
| 풀린 것 0개와 실제 명령 재기가 기준에 없음 (bugs-1) | 일부 받음 | 마친 코드로 다시 재어 ADR에 적기로 함. "기존 시험 통과"는 고치기 전에도 통과해 기준이 될 수 없고(verify의 red 검사), CI가 전체 시험을 돌림 |
| 이름이 맞는 시험이 없어도 verify가 0으로 끝남 (bugs-1) | 받음 | 실패 시험 커밋 전에 항목마다 실패를 확인함 |
| `&&#`, `\|#`, CRLF, `\`로 끝나는 주석이 빠짐 (bugs-1) | 받음 | 기준과 시험에 넣음 |
| 겹친 `$( )`와 닫히지 않은 `$(`의 시간 기준이 없음 (bugs-1) | 받음 | 둘째 기준에 2초를 넣음 |
| 읽기를 더할지, 둘째를 바꿀지, T-121을 먼저 할지 (bugs-1) | a: 더함 | 독립 의견 셋도 모두 a. 둘째 읽기를 없앨 조건을 ADR에 적음 |
| `bash -c`와 `$( )` 안까지 할지 (bugs-1) | a: 함께 | 독립 의견 셋도 모두 a. 같은 원인임 |

