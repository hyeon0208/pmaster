## Review (plan) 2026-12-26 23:47 tests-in-strings

Reviewers: 1 (size small, range 1 from the autonomous run's start screen)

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
| 1. 읽는 법이 틀리는 자리가 이미 있으면 새 세기가 삭제를 놓침 (bugs-1) | 받음(a) | 시험 결과가 맞음. 전의 세기도 함께 견줌 |
| 2. audit의 이름 변경, `backend/src/test`, 링크, exit 2에 기준이 없음 (bugs-1) | 일부 받음 | 이름 변경과 `backend/src/test`는 `wrapped-assertion`의 테스트에, 링크는 따로 둔 테스트에 넣음. exit 2는 `git diff`가 먼저 실패해 따로 만들 수 없는 상황이라 코드로만 막음 |
| 3. 줄마다 세기를 지키는 예가 없음 (bugs-1) | 받음 | 구현 전에도 통과하므로 `wrapped-assertion` 테스트 안에 예로 넣음 |
| 4. 같은 수를 더하면 통과 (bugs-1) | 받음 | 범위 밖에 적음 |
| 5. CHANGELOG (bugs-1) | 받음 | 전에 통과하던 변경이 실패할 수 있다고 적음 |
| 새로 시작한다면: TypeScript 파서 (bugs-1) | 유지 | 의존성이 늘고 Kotlin은 읽지 못함 |

