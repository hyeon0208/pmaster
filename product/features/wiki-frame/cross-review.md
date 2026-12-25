## Review (plan) 2026-12-25 11:10 wiki-frame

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
| 옛 목차 도구를 남긴 프로젝트에서 새 hook이 깨질 수 있음 | 고침 | 새 hook은 옛 도구에도 있는 함수만 불러옴. "읽기 강제가 그대로 막는다"를 기준에 더함 |
| 자기 문서를 쓰는 프로젝트의 `AGENTS.md`가 없는 위키를 가리킴 | 고침 | `new-projects` 기준에 더함 |
| "문서 언어"의 판정법이 없음 | 고침 | 글자로 판정한다고 적음 |
| "사람이 본다"는 명령으로 판정할 수 없음 | 그대로 둠 | `product/AGENTS.md`가 그런 것은 항목에 적으라고 함 |
| 이름이 맞는 테스트가 없어도 통과함 | 고침 | 첫 커밋에 일곱 항목의 테스트를 모두 넣음 |
| 설명의 길이 기준이 없음 | 고침 | 150자, `page-rules`에서 검사 |
| 직접 만든 `docs/index.md`가 있을 때의 동작이 없음 | 적음 | 권한 것(새 목차도 만들기)과 달리 지금처럼 만들지 않음. 목차가 둘이 됨 |
| 업데이트로 pmaster의 위키 페이지가 들어올 수 있음 | 고침 | `update-moves` 기준에 더함 |
| Q1~Q5가 "AI가 혼자 정한 것"에 없음 | 고침 | 그 절과 service-wiki 변경 이력에 적음 |
| 목차의 언어, 사람이 만든 `docs/wiki/` | a로 정함 | `pmx-auto decide`의 의견 셋과 검토자가 모두 a를 권함 |
| 목차 자리는 그대로 두고 종류만 더하기 (fresh) | 하지 않음 | 목차 합치기는 사용자가 승인함 |
| PR 둘로 나누기 (fresh) | 하지 않음 | 규칙과 자리가 같은 코드에 있고, 자율 작업은 한 작업에 PR 하나임 |
