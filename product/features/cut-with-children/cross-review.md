## Review (plan) 2026-12-22 07:07 cut-with-children

Reviewers: 1 (size small, range 1 from the autonomous run's start screen)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 테스트가 고치기 전에 멈춤 (bugs-1) | 고침: 가짜 프로세스는 스스로 끝나고(수십 초), 테스트마다 timeout과 남은 pid 정리 | 기준 커밋에서 멈추지 않고 실패해야 red가 됨 |
| "곧"을 잴 수 없음 (bugs-1) | 고침: "가짜가 스스로 끝나기 전에"로 적고 runClaude에 graceMs·pollMs(테스트만) | 초 숫자는 기준에 넣지 않음(부하에 흔들림, T-054) |
| SIGKILL 뒤 출력 기다림 시간 (bugs-1) | 고침: 1초 | verify의 sh와 같음 |
| 끊긴 claude의 ok (bugs-1) | 고침: 제한 시간·정지로 끊기면 ok false, 기준 단계에 넣음 | 끊긴 세션은 끝을 내지 못함 |
| proveCheck async (bugs-1) | 고침: 무엇 2에 적음, 기존 테스트에 await만 더함 | 테스트 수 그대로 |
| 밖에서 끊긴 증명의 proof 파일 (bugs-1) | 고침: 쓰지 않음, 있던 것은 그대로 | 지금도 같음, 출력에 끊겼다고 나옴 |
| 정상 종료 뒤 출력을 잡은 배경 프로세스 (bugs-1) | decide: 5초 뒤 묶음째 끊고 결과 그대로(의견 셋 일치) | 3시간 낭비, 포트 충돌 |
| 한 경우가 끊긴 뒤 남은 경우 (bugs-1) | decide: 돌리지 않고 not run(의견 셋 일치) | 결과가 이미 정해짐 |

