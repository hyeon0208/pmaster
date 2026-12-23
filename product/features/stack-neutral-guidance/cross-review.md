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

## Review (code) 2026-12-23 02:19 stack-neutral-guidance

Reviewers: 3 (size large, range 3 from --reviewers)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, structure, screen | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, security | chief architect | Claude sub-agent |  |
| goal-3 | goal, tests | senior product manager (PM) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 완료 기준에 쓰는 명령이 루트에서 돌지 않음 (bugs-1) | accepted | `Commands` 절 셋에 어느 폴더에서 도는지와 `cd <폴더> &&`를 적고 테스트가 확인함 |
| `scripts/verify`가 모르는 스택은 명령을 찾아도 VERIFIED가 이 변경을 보지 않음 (fresh-2) | accepted | 그때도 `checks` 항목을 사람에게 주게 함 |
| `sng-moved`가 문장 일부와 60줄 이상만 봄 (bugs-1, goal-3) | accepted | 문장 전체를 적고 줄 수를 고정. 완료 기준의 "적힌 절"은 "문장 전체"로 바꿈(아직 승인 전) |
| `sng-conflicts`와 `sng-skills`가 모순이 되살아나도 통과함 (goal-3) | accepted | 핵심 문장 전체와 금지어를 확인. 글을 29가지로 망가뜨려 28가지를 잡음. 남은 하나는 규칙이 아닌 안내 글 |
| `sng-commands`가 명령의 용도를 보지 않음 (goal-3) | accepted | 표의 줄마다 확인 |
| 설치된 문서는 있는지만 봄 (goal-3) | accepted | 패키지 이름을 바꾼 내용과 같은지 확인 |
| 외부 호출 중 트랜잭션 규칙이 늘 읽히는 문서에 없음 (fresh-2) | accepted | 스택과 상관없는 말로 `backend/AGENTS.md`에 더함 |
| 옮긴 규칙의 우선순위가 내려감 (fresh-2) | accepted | 참고 문서의 규칙은 이 문서에 적힌 것과 같다고 적음 |
| Next.js 명령의 폴더가 pmaster 안에서 틀림 (bugs-1) | accepted | `templates/frontend/nextjs/`로 적음. 새 프로젝트에서는 `frontend/`로 바뀜 |
| 리팩터링을 미룬 곳에 절차가 없음 (bugs-1) | accepted | `pmx-review` 코드 단계와 자율 작업 문장에 더함 |
| `checks`에 항목이 없으면 작업마다 다시 물음 (bugs-1) | accepted | "검사 없음" 답을 `PLAN.md`에 적고 다시 묻지 않음 |
| `be-feat`가 프론트 명령의 자리를 말하지 않음 (goal-3) | accepted | 경로를 적음 |
| `openapi.json`이 있는지 보는 단언은 관계없음 (bugs-1, goal-3) | accepted | 지움. `pmx-adopt` 단언은 `sng-skills`로 옮김 |
| 공용 테스트 바탕 클래스가 Clock을 함께 쓴다는 옛 문장이 사실이 아님 (새 프로젝트 시험) | accepted | `BaseControllerTest`에는 고정 Clock이 없음. 옮기지 않고 이미 있던 맞는 문장을 가리킴 |
| 사람의 승인 전에 구현됨 (fresh-2, goal-3) | 사람이 정함 | 작업 지시가 밤새 구현과 검토까지 하라고 함. 승인 줄을 비워 두고 PR을 열지 않음. plan gate가 막지 않은 까닭은 세션을 연 폴더의 작업만 보기 때문임 |
| 승인된 `spring-exception`의 단계 글이 맞지 않음 (bugs-1, fresh-2, goal-3) | 사람이 정함 | 승인된 글이라 고치지 않음. PR 글과 보고에 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 대조표를 계속 도는 테스트로 두지 않고 한 번의 기록으로 둠 (fresh-2) | keep | 상위 성공 기준이 "빠진 규칙이 없음"을 확인하라고 함. Spring 문서를 다듬을 때 표도 고쳐야 하는 부담은 남음 |
| `scripts/verify`가 고른 검사를 보여 주는 명령을 두고 스킬은 그것만 돌림 (fresh-2) | next task | 명령을 찾는 네 단계가 하나로 줄어듦. verify는 다른 작업이 고치는 중이라 새 작업으로 사람에게 제안함(TASKS.md에는 넣지 않음) |

### Re-review

세 자리 모두 CLEAR. 작은 점은 모두 고침: "검사 없음" 답에 날짜와 답한 사람을 남기고 보고에 밝힘(bugs-1, fresh-2), CI가 판정하면 그 로그에서 검사 이름을 봄(bugs-1, fresh-2), `pmx-adopt`가 `Commands`에 돌리는 폴더도 쓰게 함(bugs-1), 대조표에 두 줄과 옮기지 않은 문장의 이유를 더함(goal-3), 날짜만 바뀐 `testing` 문서를 되돌림(goal-3). 고치지 않은 것: 글을 새로 더하는 모순(예: "매 단계마다 구조를 정리")은 테스트가 다 잡을 수 없음(goal-3).

### 사람이 정한 것 (2026-12-23, hyeonjun)

- 기획과 완료 기준 4개, 스킬 패치를 승인함. 명령을 찾는 순서에 폴더의 `AGENTS.md`를 두는 것도 승인함.
- `spring-exception`은 단계 글의 틀린 파일 위치만 고침. 항목, 설명, verify는 그대로임.
