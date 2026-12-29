# leader-gaps 진행 기록

T-192: 도는 중에 더한 작업에서도 사람이 정할 일을 가려내고, 모든 리더가 `risky:` 줄을 안내받음.

- 2026-12-29 task: T-192
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: 작지 않음 — 자율 작업이 무엇을 해도 되는지 막는 검사임 (by 자율 작업)
- 2026-12-29 읽은 문서: TASKS.md T-192, product/PRODUCT.md, docs/wiki/architecture/autonomous-start.md·autonomous-review.md·autonomous-runner.md, leave-decisions의 intent·acceptance·progress, pmx-run·pmx-plan·pmx-review·pmx-tdd 스킬
- 2026-12-29 decision: 더하는 작업의 제목을 prepare와 같은 규칙으로 보고, 결정을 말하기만 한 제목도 거절함. --why는 보지 않음 — 의견 셋 일치, 잘못 거절한 것은 되돌릴 수 있음 (by 자율 작업)
- 2026-12-29 decision: 거절한 리더에게 이유와 함께 progress.md의 확인하지 못한 것 줄이나 BLOCKED로 남기라고 하고, 보고서에 새 칸은 만들지 않음 — 의견 셋 일치, 둘 다 이미 보고서에 나옴 (by 자율 작업)
- 2026-12-29 decision: CRLF는 `parseTaskLines`에서 고침 — 의견 셋 일치, verify·status·land도 같은 줄을 읽지 못했음 (by 자율 작업)
- 2026-12-29 decision: `depends`의 번호는 `planOf`가 목록을 읽을 때 한 번 골라냄. 목록에 있는 번호의 꼴로 맞추고 자기 번호는 뺌 — 의견 셋 일치, 순서도 같은 틈이 있었음 (by 자율 작업)
- 2026-12-29 decision: `risky:` 줄은 언제나 안내하고 "검토자를 줄이지 않음, 늘 수 있음, 보안을 앞자리에 둘 수 있음"이라고 말함 — 의견 셋 일치, 1명이면 둘째 자리가 없음 (by 자율 작업)
- 2026-12-29 decision: origin/main이 이 컴퓨터에 없으면 add-task가 더하지 않음 — 의견 하나와 기획 검토자 둘이 같음, 리더가 고칠 수 있는 기록만으로는 알 수 없음 (by 자율 작업)
- 2026-12-29 decision: 거절한 제목과 이유를 실행의 log.jsonl에 남김 — 리더가 적지 않아도 흔적이 남음 (by 자율 작업)
- 2026-12-29 review: plan 2 reviewers, 13 findings (11 fixed)
- 2026-12-29 approved: acceptance (bug, 4 items) by 자율 작업
