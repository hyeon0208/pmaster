# tasks-done 진행 기록

- 2026-12-29 task: T-236
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 note: 작은 변경이 아님: 파일 여럿을 고치고 검사(`scripts/verify`, `scripts/land`)와 자율 작업의 판단에 닿음
- 2026-12-29 review: plan 2 reviewers, 15 findings (14 fixed)
- 2026-12-29 decision: 줄은 명령(`scripts/lib/task-done.mjs`)이 옮기고 `--undo`로 되돌림 — 의견 셋이 일치하고, 8만 자가 넘는 파일을 끝낼 때마다 읽지 않아도 됨 (by 자율 작업)
- 2026-12-29 decision: `TASKS-DONE.md`를 먼저 쓰고 `TASKS.md`에서 지움. 같은 번호가 두 곳에 있으면 남은 작업으로 봄 — 겹친 것은 검사가 알리지만 잃은 줄은 아무도 모름 (by 자율 작업)
- 2026-12-29 decision: 새 프로젝트의 양식에서 `## Completed`를 빼고, 옛 자리에 계속 적는 프로젝트에는 알리지 않음 — 빈 칸이 있으면 거기에 적고, 옛 파일은 그대로 동작해야 함 (by 자율 작업)
- 2026-12-29 decision: 함께 끝난 작업이 겹치는 것은 저절로 합치지 않고 T-132에 맡김 — 틀린 합치기는 기록을 말없이 잃음 (by 자율 작업)
- 2026-12-29 approved: intent and acceptance (6 items) by 자율 작업
- 2026-12-29 note: 계획 검토 뒤 `number-twice`와 `main-finished`의 verify에 테스트 파일을 더하거나 바꿈: 자율 작업과 `scripts/land --ci`의 테스트 도구가 그 파일에 있음
