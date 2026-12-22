## Review (plan) 2026-12-23 03:17 resume-criteria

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
| 로컬 `refs/remotes/origin/main`을 믿음 (bugs-1 security) | accepted, 계획과 완료 기준에 넣음 | 리더가 옮길 수 있는 ref. main도 같은 `ls-remote`로 읽음 |
| 브랜치 이름으로 받으면 추적 ref가 움직여 사람 커밋을 덮어씀 (bugs-1) | accepted, 계획에 넣음 | `--force-with-lease`는 추적 ref를 봄. 커밋 이름으로만 받음 |
| 사람이 PR을 닫거나 머지하고 브랜치를 지운 것을 변조로 봄 (bugs-1) | accepted, 다른 방법으로 | PR 상태를 묻는 호출을 늘리지 않고, 올린 브랜치가 없으면 다른 이유로 보류하고 멈춤 개수에서 뺌 |
| 판정한 커밋만 push, 올린 뒤 더한 기준 파일 (bugs-1 tests) | accepted, 완료 기준에 넣음 | `criteriaFacts`를 그대로 쓰면 뒤에 더한 파일 때문에 정상 작업이 보류됨 |
| 저장본만 있고 브랜치가 어디에도 없음 (bugs-1) | accepted, 계획에 넣음 | 확인할 수 없으므로 보류 |
| 첫 push 전에 기준 커밋을 고쳐 썼다가 되돌린 정상 작업도 보류됨 (bugs-1) | accepted, 한계에 적음 | 변조와 구별할 수 없음. 커밋은 로컬 브랜치에 남음 |
| 실행기가 죽기 전에 바뀐 git 설정 (bugs-1 security) | accepted, 한계에 적음 | `headRefOid`를 묻는 `gh`도 같은 설정에서 저장소를 정하므로 막지 못함 |
| `ls-remote`에 제한 시간이 없음, 견준 커밋을 로그에 (bugs-1) | accepted, 계획에 넣음 | 1분 |
| 다른 값을 적은 다음 작업이 아직 없음 (bugs-1) | accepted, TASKS.md T-081 | 적음 |
| 한 건만 달라도 멈출까 (bugs-1, 사람이 정할 것 A) | decide로 물음(questions-2.md), 갈라서 정함 | 올린 커밋과 다르면 한 건이라도 멈추고, 로컬 기준 커밋하고만 다르면 그 작업만 보류. 거짓 정지는 로컬 비교에서만 나므로 |
| 고정 복사본도 함께 다룰까 (bugs-1, 사람이 정할 것 B) | 다음 작업 T-081, 후보로만 적음 | 의견 셋 일치. 이슈에 해시를 남기는 안은 풀 것이 더 있음(T-081에 적음) |
