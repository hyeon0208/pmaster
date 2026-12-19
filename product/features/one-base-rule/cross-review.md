## Review (plan) 2026-12-19 19:37 one-base-rule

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
| origin/main 태그가 있으면 symbolic-ref --short가 remotes/origin/main을 내어 기준이 사라짐 (bugs-1) | 받음 | --short 없이 읽고 기준 3에 origin/HEAD를 넣음 |
| status가 resolveBase의 무엇을 쓰는지 없음 (bugs-1) | 받음 | 전체 이름 ref를 돌려주고 status가 씀 |
| guard 목록에 remote add --mirror, fast-import, set-branches, remove·rename-section이 빠짐 (bugs-1) | 받음 | 기준 4·5에 더함 |
| 과잉 차단을 보지 않음 (bugs-1) | 받음 | 기준 4·5가 열어 두는 명령도 봄 |
| GITHUB_BASE_REF가 새 테스트에 샘 (bugs-1) | 받음 | 테스트 파일 맨 위에서 지움 |
| 갈라졌을 때 status가 대기로 잘못 보임 (bugs-1) | 받음(B) | 갈라졌을 때만 양쪽 TASKS.md를 봄, 회귀 테스트 |
| merge-base가 HEAD이면 INCONCLUSIVE로 하는 다른 설계 (bugs-1) | 하지 않음 | 막 만든 브랜치의 정상 경우와 구분해야 하고 최종 판정은 CI가 함 |
