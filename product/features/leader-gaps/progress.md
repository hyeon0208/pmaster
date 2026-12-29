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
- 2026-12-29 red: `test: leader-gaps acceptance criteria` — 테스트 8개가 고치기 전 코드에서 모두 실패
- 2026-12-29 fix: `add-task`가 더하기 전에 `splitForPerson`으로 보고, `planOf`가 `depends`의 번호를 골라내고, 작업 줄과 기획의 CRLF를 읽고, `risky:` 안내를 언제나 함. 제목은 `words.mjs`의 `sameTask`로 견줌
- 2026-12-29 note: `auto.test.mjs`의 add-task 테스트 저장소에 origin/main을 만들어 줌(없으면 더하지 않게 되어서). 확인은 그대로임
- 2026-12-29 verify: 완료 기준 4개와 leave-decisions의 5개 통과. 바뀐 함수를 쓰는 테스트 파일 39개(테스트 701개) 통과. `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음 (human interventions: 0, none)
- 2026-12-29 확인 못 함: 실제 자율 작업에서 리더가 add-task 거절을 받은 뒤 안내대로 하는지
- 2026-12-29 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-29 self-correct: nothing due
- 2026-12-29 fix: 1회차 검토의 지적 4개를 고침 — ① 3개를 다 더한 뒤에도 사람이 정할 작업이면 그 이유를 알리고 log.jsonl에 남김 ② `TASKS.md`의 제목에 보이지 않는 문자가 있어도 같은 제목으로 봄(`sameTask`가 띄어쓰기와 함께 보지 않음) ③ `T-99 [decision] …`처럼 번호 뒤에 꼬리표가 온 제목도 더하지 않음 ④ 작업 파일의 `depends`가 목록이 아니라 글 하나여도 읽음. 늘린 테스트 3개가 고치기 전에 실패함
- 2026-12-29 note: "scripts/verify를 돌리지 않았다"는 지적에는 이의를 적음 — 이 저장소는 CI가 판정하고, 머지되는 커밋에서 CI가 그것을 돌림
- 2026-12-29 note: 꼬리표나 번호가 아닌 글 뒤에 온 `[decision]`(`(asked) [decision] …`)은 보지 않음. 표시를 말하기만 하는 보통 작업을 잘못 거절하지 않으려는 것
- 2026-12-29 verify: 완료 기준 4개와 leave-decisions의 5개, 고친 함수를 쓰는 테스트 파일 10개, `npm run check:docs` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음 (human interventions: 0, none)
