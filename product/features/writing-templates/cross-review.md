## Review (plan) 2026-12-22 22:27 writing-templates

Reviewers: 3 (size normal, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, security | chief architect | Claude sub-agent |  |
| goal-3 | goal, tests | senior product manager (PM) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| land의 세 경로가 구분되지 않음 (1, 2, 3) | accepted | 무엇 3의 표와 tpl-land |
| land에 비밀값 검사가 없음 (1, 2) | accepted | push 전에 secretProblem |
| 글 파일을 둘 곳 (1, 2, 3) | accepted | .pmaster/pr/ |
| 보안 작업의 기준이 모호함 (1, 2) | accepted | detail 또는 toldSecurity, 비공개로 확인되지 않은 저장소 |
| 이미 열린 PR의 글 (1, 2, 3) | accepted | --body를 준 때만 바꿈 |
| 자동 검사 칸 (1, 2) | accepted | 뺌. 견본과 달라져 승인 때 알림 |
| 두 번째 업데이트에서 지워짐 (1) | accepted | 기록에 있는 파일은 프로젝트 것으로 세지 않음, tpl-keep |
| 빈 글, 코드 속 주석 (1, 2) | accepted | tpl-land |
| 자기 템플릿이 있는 프로젝트에 강제할까 (2, 3) | accepted | --body는 요구하고 주석 검사는 pmaster 템플릿에만 |
| 템플릿의 소유는 되돌리기 어려움 (1) | accepted | 되돌리기 어려운 결정으로 옮김 |
| 릴리즈의 자기 템플릿 기준, 파일 이름 사례, 업데이트한 AGENTS.md (1, 3) | accepted | tpl-keep, tpl-rule |
| 이름에 맞는 테스트가 없어도 통과 (3) | accepted | 기준 커밋에 다섯 테스트를 모두 넣음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| PR 템플릿과 land만 먼저, 나머지는 다음 작업 | keep | 이슈 분리와 다른 프로젝트 전달은 사용자가 이미 정함 |
| 템플릿 없이 AGENTS.md 한 줄 | keep | 빠뜨려도 막지 못하고, 사용자가 템플릿을 원함 |

