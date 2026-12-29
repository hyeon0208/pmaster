# public-report-words 진행 기록

T-123: 자율 작업의 공개 보고서와 정지.

- 2026-12-29 task: T-123
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: 작지 않음 — 고치는 줄은 적지만 공개되는 글을 지키는 코드이고 머지를 정하는 실행기를 바꿈 (by 자율 작업)
- 2026-12-29 읽은 문서: TASKS.md T-123, docs/wiki/architecture/autonomous-*.md 9개, docs/wiki/policy/autonomous-merge.md, product/PRODUCT.md, pmx-run·pmx-plan·pmx-review 스킬
- 2026-12-29 review: plan 2 reviewers, 14 findings (11 fixed)
- 2026-12-29 decision: git과 `gh`의 말은 이유를 적을 때 `publicWords`로, 공개 이슈의 글 전체는 알려진 폴더만 한 번 더 지움 — 의견 셋 일치. 리더가 적은 까닭에도 경로가 나옴 (by 자율 작업)
- 2026-12-29 decision: 치명적이 아닌 보안 지적이 나온 작업은 머지돼도 리더의 글을 공개 이슈에 싣지 않고, 정한 것이 몇 개 가려졌는지 적음 — 의견 셋 일치, 개수 적기는 하나가 조건으로 냄 (by 자율 작업)
- 2026-12-29 decision: `gh`는 부름마다 1분 뒤 SIGKILL로 끊고 나온 글은 버림 — 의견 셋 일치. 모두 비동기로 바꾸면 머지 판정의 순서까지 바뀜 (by 자율 작업)
- 2026-12-29 decision: 끊긴 머지는 다섯 번까지 다시 묻고, 그래도 열려 있으면 "답이 없음"으로 보류 — 의견 셋 일치 (by 자율 작업)
- 2026-12-29 decision: 끊긴 뒤 이슈는 실행 번호의 표시로 찾은 다음에만 새로 만듦 — 의견 하나와 검토자가 냄 (by 자율 작업)
- 2026-12-29 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-29 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-29 red: 세 항목 모두 고치기 전 코드에서 단언으로 실패함 (`node --test scripts/test/public-report-words.test.mjs`: 15개 가운데 13개 실패). 통과한 둘은 고친 뒤에도 그대로여야 하는 동작(보안 지적이 모두 닫힌 작업의 글, 늦게라도 된 머지)
