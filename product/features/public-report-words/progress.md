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
- 2026-12-29 fix: `gh`를 부르는 함수를 `origin.mjs` 하나로 모아 제한 시간을 둠. 이유의 글은 `Runner.told`, 공개 이슈 전체는 `withoutFolders`, 가리는 조건은 `mayBeOpen`
- 2026-12-29 review: 코드 단계는 실행기의 검토자가 함 (by 자율 작업)
- 2026-12-29 self-correct: nothing due
- 2026-12-29 확인 못 함: 실제 GitHub가 답하지 않을 때와 실제 밤샘 실행 (멈춰 있는 가짜 `gh`로만 확인)
- 2026-12-29 확인 못 함: 답 없이 만들어진 이슈가 실제 GitHub의 목록에 얼마나 빨리 나오는지
- 2026-12-29 verify: 바뀐 파일을 쓰는 테스트 파일 49개에서 1012개 통과, 2개 실패(`pre-push.test.mjs`: 이 세션의 `PMX_AUTO_RUN` 때문. 그 변수를 빼면 8개 모두 통과). `npm run check:docs`·`check:config` 통과. `check:skills`는 이 컴퓨터에 깔린 플러그인의 스킬이 겹친다고 실패함(이 변경과 상관없음). `scripts/verify`는 돌리지 않음(실행기와 CI가 함)
- 2026-12-29 review: 1회차 지적 6건을 모두 고침 (치명적 4건, 사소한 것 2건). 더한 테스트 5개는 고치기 전 코드에서 실패함
- 2026-12-29 decision: 경로가 어디서 끝나는지 알 수 없으면 뒤의 말까지 지움 — 공개한 것은 거둘 수 없고, 이 컴퓨터의 보고서에는 그대로 있음 (by 자율 작업)
- 2026-12-29 decision: 답 없이 끊긴 이슈는 10분 동안 찾기만 하고 새로 만들지 않음 — GitHub 문서에 요청은 10초 뒤 끝난다고 있음. 영영 만들지 않으면 처음의 짧은 끊김 하나로 아침 보고서 이슈가 없어짐 (by 자율 작업)
- 2026-12-29 verify: 완료 기준 3개의 테스트 20개, 실행기 코드를 쓰는 다른 테스트 파일 44개, `check:docs`, `check:config` 통과. `writing-templates.test.mjs`는 PR을 여는 함수가 기다리는 함수가 되어 부르는 곳에 `await`만 더함(단언은 그대로). `scripts/verify`는 돌리지 않음
