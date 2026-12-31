## Review (plan) 2026-12-31 09:49 wiki-plans-guides

Reviewers: 1 (size small, range 1 from the autonomous run's start screen, risky: 문서를 읽게 하는 hook의 규칙을 고침)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, security, fresh, goal, structure, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

Not used (every seat is Claude's): Codex subscription

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 요약과 범위 밖이 hook의 변경을 말하지 않음 (bugs-1) | accepted | intent의 요약과 범위 밖을 고침. PR 글에도 동작 변경으로 적음 |
| 읽을 문서에 `progress.md`가 빠짐 (bugs-1) | accepted | intent에 셋을 모두 적음 |
| 다른 프로젝트에는 `guides.md`가 없음 (bugs-1) | accepted | intent와 PR 글에 적음 |
| 완료 기준이 보지 않는 것: 기획서가 아닌 파일 3종, `.md`가 아닌 파일의 참조, 다른 언어의 틀 (bugs-1) | accepted | 완료 기준은 바꾸지 않음. 리더가 지운 뒤 직접 찾아보고 `progress.md`에 적음 |
| 대조가 옳은지는 시험이 판정하지 못함 (bugs-1) | accepted | 검토자 2명이 "옮기지 않음"인 줄까지 원본과 견줌. 대조를 기록한 커밋과 지우는 커밋을 나눔 |

### Fresh start decision

| Alternative | Choice | Reason |
|---|---|---|
| hook 변경을 다른 작업으로 나누기, 또는 기준에서 `docs/experts/`를 빼기 (bugs-1) | keep | 정규식 한 곳이고 되돌리기 쉬움. 나누면 이 작업의 기준이 먼저 머지될 작업을 기다림. 기준을 빼는 것은 사람의 승인이 필요함. 검토자도 이대로를 권함 |
| 원본을 남기고 "옛 기록"으로 표시만 하기 (bugs-1) | keep | 검색에 옛 동작이 계속 나오고, 앞의 일곱 주제와 달라짐 |
