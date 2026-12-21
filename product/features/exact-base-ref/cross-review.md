## Review (plan) 2026-12-22 03:38 exact-base-ref

Reviewers: 1 (size normal, range 1 from the autonomous run's start screen)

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
| 검사 중 리더의 테스트가 추적 ref를 옮기면 범위가 빔 (bugs-1) | 받아들임 | 회차마다 커밋으로 한 번 바꿔 씀. runner-checks에 그 경우를 넣음 |
| 충돌 안내가 짧은 이름을 씀 (bugs-1) | 받아들임 | 안내를 전체 이름으로, runner-main-moved에 단계 추가 |
| judge가 뒤처진 로컬 main을 씀 (bugs-1) | 거절, 범위 밖에 적음 | 의견 셋이 "지금 동작 유지"로 답함. judge를 쓰는 프로젝트는 대개 PR 없이 로컬에 합쳐 로컬이 앞섬. `show main:…`은 고침 |
| `--base` 이름 읽는 순서가 없음 (bugs-1) | 받아들임 | 표로 적음 |
| resolveBase로 바뀌는 경우(dev 없음, 기준 없음)가 없음 (bugs-1) | 받아들임 | 무엇 5에 적음 |
| 남는 짧은 이름 (bugs-1) | 받아들임 | 범위 밖에 이유와 함께 적음 |
| 태그와 브랜치의 실패 모양이 다름, 회귀 확인 표시 (bugs-1) | 받아들임 | 둘 다 따로 돌리고 named-base에 회귀 확인이라고 적음 |
