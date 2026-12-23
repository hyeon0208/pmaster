## Review (plan) 2026-12-23 16:57 prove-install-failed

Reviewers: 2 (size small, range 2-3 from the autonomous run's start screen)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 1번이나 2번 설치만 실패할 때의 거짓 PROVEN (2) | accepted | 규칙을 "실패한 폴더 집합이 세 경우에서 같아야 증명"으로 바꿈. 더 단순하고 더 많이 막음 |
| `prove-install-some`의 단계가 고치기 전에도 통과할 수 있음 (1, 2) | accepted | 경우마다 지금 PROVEN이 나는 `--run` 꼴과 까닭 확인을 단계에 적음 |
| 이름 없는 실패(`?`)끼리 같다고 셈 (1, 2) | accepted | `?`는 한 경우만 그래도 증명 아님, 기준 `prove-install-unknown` |
| 줄바꿈 없이 끝난 npm 출력에 붙어 줄을 놓침 (1, 2) | accepted | 줄을 바꾸고 내며 stdout만 읽음. 종료 코드 0이면 줄을 무시함 |
| 같은 폴더가 다르게 실패함(node_modules가 남음/없음) (1) | accepted | 줄에 남았는지를 적고 함께 견줌. 일부만 남은 것은 범위 밖 |
| 1번 설치만 실패하면 까닭이 "propose only"라 좋은 검사가 버려짐 (1, 2) | accepted | 설치 까닭을 먼저 내고 `pmx-correct` 4절에 적음 |
| "run it again"이 늘 맞지는 않음 (1) | accepted | 또 실패하면 패치가 설치를 깨는 것이라고 까닭과 4절에 적음 |
| `installFailed: []`의 뜻이 모호함 (1) | accepted | 설치가 끝난 경우에만 칸을 둠 |
| 복사 실패를 확인하는 기준이 없음 (1, 2) | accepted | 기준 `deps-names-failed` |
| 첫 `cp`가 일부만 하고 다음 `cp`가 성공하면 `node_modules/node_modules`로 0 (1) | next task | 의견 둘이 다음 작업으로 권함. T-098, 범위 밖에 남는 구멍으로 적음 |
| `--out`으로 다른 곳에 쓰면 npm 출력도 그곳에 남음 (1) | rejected | 지금도 실행 출력이 같은 곳에 남고, 정한 사람이 고른 폴더임 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 한 번 설치해 세 경우에 복사 | keep | 의견 셋 일치: 비교는 여전히 필요하고 경우끼리 독립이 약해짐 |
| 모두 돌린 뒤 비교만 함 | keep | 의견 셋 일치: 결과가 이미 정해졌고 최대 30분을 아낌 |

