## Review (plan) 2026-12-23 02:12 stack-neutral-guidance

Reviewers: 2 (size small, range 1-5 from progress.md)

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
| 대조표에 빠지거나 잘린 규칙, 뜻이 바뀐 `:19` (bugs-1, fresh-2) | 고침 | 규칙마다 한 줄로 나누고 문장을 길게 인용. 옛 글의 문장을 새 문서와 하나씩 견줌. domain 문서에 "선택지와 이유"를 더함 |
| `be-feat`·`fe-feat`에서 빠지는 규칙의 새 자리 (bugs-1, fresh-2) | 고침 | 대조표에 둘째 표를 두고 스택 문서에 문장을 넣음 |
| 백엔드가 없으면 `api:types`가 없음 (bugs-1, fresh-2) | 고침 | 프론트 `Commands` 절에 조건을 적음 |
| 프론트 두 스택의 테스트 하나 명령을 확인하지 않음 (bugs-1) | 고침 | 완료 기준의 단계와 테스트에 더함 |
| `pmx-adopt`가 쓰는 참고 문서에 `Commands`가 없음 (bugs-1, fresh-2) | 고침 | 한 문장과 테스트를 더함 |
| 안전 규칙까지 Spring 문서로만 감 (bugs-1, fresh-2) | 고침 | 도구 이름 없는 말로 `backend/AGENTS.md`에도 둠 |
| 기존 프로젝트의 계약·타입 명령 (bugs-1, fresh-2) | 고침 | 실패한 검사의 안내 문장을 따르게 함 |
| `-P[a-z]`가 `pmx-plan`도 잡음 (bugs-1) | 고침 | 정확한 이름 `updateOpenApi`로 바꿈 |
| 리팩터링 시점이 "after VERIFIED" (bugs-1, fresh-2) | 고침 | "검사를 통과한 뒤"로 맞추고 테스트가 확인함 |
| 명령이 없을 때 사람에게 묻고 끝나면 verify가 테스트 없이 통과할 수 있음 (fresh-2) | 고침 | 사람이 넣을 `checks` 항목을 주게 함 |
| 성공 기준의 "단계 스킬"이 넓음 (fresh-2) | 고침 | `be-feat`와 `fe-feat` 두 스킬로 좁힘. 다른 스킬의 예시는 범위 밖에 적음 |
| 상위 성공 기준 4번이 빠짐 (bugs-1) | 고침 | 한 번 실행하고 progress.md에 적음 |
| 명령을 찾는 순서의 `AGENTS.md` 단계 (bugs-1) | 사람이 정함 | 상위 기획은 "둘 다 없으면 묻는다"임. 추천: 둠. 기존 프로젝트가 업데이트 뒤 매번 질문받지 않음 |
| 승인된 `spring-exception`의 단계 글이 맞지 않게 됨 (bugs-1, fresh-2) | 사람이 정함 | 승인된 글이라 고치지 않음. 추천: 글만 고침. 테스트는 application 문서에 규칙이 꼭 있게 봄 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 스킬만 고치고 `backend/AGENTS.md`는 두 번째 백엔드가 생길 때 나눔 | keep | 사람이 승인한 상위 기획 3번이 지금 나누기로 정함 |
| 스택마다 `AGENTS.md` 틀을 둠 | keep | 같은 규칙을 두 곳에 두는 문제가 남음. 늘 읽혀야 하는 안전 규칙은 스택과 상관없는 말로 남김 |

