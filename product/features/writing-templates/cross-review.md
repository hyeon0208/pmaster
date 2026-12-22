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

## Review (code) 2026-12-22 22:38 writing-templates

Reviewers: 4 (size large, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, tests | chief architect | Claude sub-agent |  |
| goal-3 | goal | senior product manager (PM) | Claude sub-agent |  |
| structure-4 | structure | tech lead (project rules and reference code) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

| Point (seat) | Decision | Reason |
|---|---|---|
| 열린 PR에 --body 없이 다시 land 못 함 (goal-3, bugs-1) | accepted | 열린 PR이면 push만 하고 본문은 그대로. 테스트 추가 |
| pmx-run 7절 안내가 서로 어긋남 (goal-3) | accepted | 채운 글과 접은 결과라고 고침 |
| 템플릿 표시 줄이 안내 주석으로 걸림 (goal-3) | accepted | 표시 줄은 빼고 올림 |
| 옛 릴리즈 트리를 계획할 때 ENOENT (structure-4) | accepted | 원본 폴더가 없으면 빈 목록. 테스트 추가 |
| 자기 템플릿이 skipped에 영구 기록 (structure-4) | accepted | 기록하지 않고 매번 판정. 테스트 추가 |
| autonomous-work, configuration 문서 빠짐 (structure-4) | accepted | 두 문서에 추가 |
| Enforced Rules 표에 없음 (structure-4) | accepted | 한 줄 추가 |
| PR 템플릿 찾는 규칙이 두 곳 (structure-4, fresh-2) | accepted | 설치 코드가 prTemplate을 함께 씀 |
| ko·zh 글 검사가 시험되지 않음 (fresh-2) | accepted | 세 언어 모두 시험 |
| 공개 여부 판정이 시험되지 않음 (fresh-2) | accepted | PUBLIC, 실패, PRIVATE을 실제 실행기 단계로 시험 |
| --body 없는 열린 PR 시험 없음 (fresh-2) | accepted | 템플릿이 있을 때와 없을 때 모두 시험 |
| 템플릿 폴더를 land에서 시험하지 않음 (fresh-2) | accepted | 사례 추가 |
| 정규식으로 코드 블록을 가려 오탐 (fresh-2, bugs-1) | accepted | 템플릿에 있던 주석이 남았는지만 봄. 요약은 원문으로 검사 |
| drafts 사본 (fresh-2) | accepted | 삭제. 승인된 글은 git 이력과 install/github/ko에 있음 |
| 자율 작업의 PR 글이 낡음 (bugs-1) | accepted | 글이 바뀌면 gh pr edit. 테스트 추가 |
| 글 파일 읽기 오류가 실행을 멈춤 (bugs-1) | accepted | problem으로 돌려줌. 테스트 추가 |
| 심볼릭 링크로 다른 파일이 올라감 (bugs-1) | accepted | .pmaster/pr/ 안의 일반 파일만 받음. 테스트 추가 |
| 폴더를 가리키는 링크면 EISDIR (bugs-1, fresh-2, 재검토) | accepted | 프로젝트 자기 것으로 봄. 테스트 추가 |

### Fresh start decision

| Alternative | Choice | Reason |
|---|---|---|
| 템플릿의 주석만 비교 | change now | 더 단순하고 오탐이 없음 |
| 찾는 함수 하나로 | change now | 설치와 land의 판단이 갈리지 않음 |
| drafts 삭제 | change now | 같은 글이 세 곳에 있었음 |
