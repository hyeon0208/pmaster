## Review (plan) 2026-12-26 06:59 guard-behind-tools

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
| `repeat 3 do …; done`이 빠짐 (bugs-1) | 받음 | 기준과 시험에 넣음 |
| `find /tmp/a . -delete`가 통과함 (bugs-1) | 받음 | `-exec rm`의 기준이 되는 규칙이라 함께 고침. 더 막는 쪽으로만 바뀜 |
| `find … -exec sh -c '… "$1"' _ {}` (bugs-1) | 일부 받음 | `sh -c '… {} …'`는 기준에 넣음. `"$1"`은 그냥 써도 통과하는 전부터 있던 틈이라 한계로 적음 |
| 풀린 것 0개를 확인하는 항목이 없음 (bugs-1) | 일부 받음 | 고치기 전에도 통과해 기준이 될 수 없음(verify의 red 검사). 완료 조건으로 적고 수를 ADR에 남김. 도구별 회귀는 이미 있는 `guard-wrapper-options`가 지킴 |
| `once`가 `find -exec`를 건너뛸 수 있음 (bugs-1) | 확인함 | `find`는 모든 읽기에서 `-exec`를 꺼내므로 첫 읽기부터 판정함. 안에 `env -u` 같은 도구가 있으면 그 이름 때문에 읽기가 구분됨. 그 꼴을 기준에 넣음 |
| 2초 제한이 흔들릴 수 있음 (bugs-1) | 그대로 | 시험용 사본에서 0.5초쯤. 이미 있는 시간 시험과 같은 방식임. `git`을 띄우지 않는 글로 잼 |
| `find -exec rm`을 막을지 (bugs-1, 사람이 정할 것) | 막음 | 독립 의견(위험)과 같은 권고. 결정표에 예외로 적음 |
| `npm exec`, `pnpm dlx`를 이번에 넣을지 (bugs-1, 사람이 정할 것) | 새 작업(T-169) | 독립 의견 셋이 모두 이번 범위에서 뺌. 하위 명령까지 읽어야 해 도구 표와 방식이 다름 |
| T-121이 더 근본적임 (bugs-1) | 그대로 | T-121은 사람이 정할 일로 이미 등록됨 |

