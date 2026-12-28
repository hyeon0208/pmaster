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
- 2026-12-29 decision: 두 파일은 `task-records.mjs`의 `taskLinesFrom` 하나로 읽음. `product/PRODUCT.md`와 `PLAN.md`에서는 끝난 작업이 있는 곳을 가리키는 문장만 고침 — 읽는 곳마다 따로 고치면 하나가 빠지고, 두 문서의 문장은 그대로 두면 틀린 말이 됨 (by 자율 작업)
- 2026-12-29 decision: `scripts/lib/task-done.mjs`는 ⚠ 목록에 넣고 검토자는 1명 그대로 둠 — 검사가 이름을 대는 파일이지만 머지를 정하지 않음 (by 자율 작업)
- 2026-12-29 note: 옮긴 140줄은 `f50ffff`의 `TASKS.md` Completed와 바이트까지 같음(옮긴 직후 견줌, 그 뒤 T-236을 명령으로 더함). 이 저장소에서 옮기고 `--undo`로 되돌리면 두 파일이 처음과 같음
- 2026-12-29 note: 확인: 이 기능의 테스트와 바뀐 코드를 쓰는 테스트 파일 52개, `npm run check:docs`, `npm run check:config`. 처음 돌렸을 때 셋이 실패해 고침: `verify` 칸이 없다는 글은 파일 이름을 하나만 말하게, ⚠ 목록에 새 명령을 더함
- 2026-12-29 확인 못 함: 실제 밤샘 실행과 실제 GitHub에서 두 파일을 읽는 것(가짜 `gh`·`claude`와 이 컴퓨터의 저장소로만 확인함)
- 2026-12-29 확인 못 함: 연결한 실제 프로젝트에서 업데이트한 뒤 옛 `TASKS.md`가 그대로 동작하는지(임시 프로젝트로만 확인함)
- 2026-12-29 확인 못 함: 중국어 글을 원어민이 읽은 것
