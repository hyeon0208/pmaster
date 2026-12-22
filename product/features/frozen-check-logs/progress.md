# frozen-check-logs 진행 기록

T-054: 실패한 고정 검사의 로그 남기기.

- 2026-12-23 task: T-054
- 2026-12-23 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-054와 T-046 기록으로 말할 수 있음 (by 자율 작업)
- 2026-12-23 decision: 실패한 테스트 이름은 `scripts/verify`가 출력과 `result.json`에 적고 실행기는 그것을 읽음 — 의견 셋 일치, CI 로그와 평소 verify에도 이름이 나옴 (by 자율 작업)
- 2026-12-23 decision: 통과하지 못한 고정 검사의 증거 폴더 전체를 남기고 링크는 빼며 크기 제한은 두지 않음, 작업마다 마지막 6번 — 의견 셋 일치(크기 제한은 하나만 권함), 부하 때문에 난 실패는 옆 검사의 로그도 필요함 (by 자율 작업)
- 2026-12-23 decision: 보고서에는 검사 이름·테스트 이름·`~`로 줄인 로그 자리만 싣고, 공개 저장소에서 보안 내용을 받은 작업은 이름도 싣지 않음 — 의견 셋 일치, 오류 글에 이 컴퓨터의 값이 섞일 수 있음 (by 자율 작업)
- 2026-12-23 decision: 고쳐져 머지된 작업도 내역에 "머지 전에 실패함"으로 남기고 문제로 세지 않음 — 의견 셋 일치, T-046의 flaky가 이 경우 (by 자율 작업)
- 2026-12-23 decision: CI에서 실패한 테스트 이름은 이번에 보고서에 싣지 않고 TASKS.md T-080에 적음 — 의견 셋 일치, 실행기가 지우는 로그가 아님 (by 자율 작업)
- 2026-12-23 review: plan 1 reviewer, 12 findings (9 fixed in the plan, 1 kept as is, 2 next tasks)
- 2026-12-23 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-23 approved: acceptance (bug, 4 items) by 자율 작업
- 2026-12-23 red: 8285d26 `test: frozen-check-logs acceptance criteria`에서 네 항목의 테스트 10개가 모두 동작을 보는 단언에서 실패
- 2026-12-23 fix: 구현 뒤 다시 읽다가 `failedTests`가 아주 긴 한 줄(800KB)에서 1분 넘게 걸리는 것을 찾음. 100KB 줄로 실패하는 테스트를 먼저 넣고(9.5초), 1000자가 넘는 줄은 이름으로 보지 않게 고침
- 2026-12-23 verify: 관련 테스트(실행기·verify·Stop hook·mistakes·land·CI·리뷰·기록) 440개 통과, 긴 줄을 고친 뒤 네 항목의 명령과 verify·Stop hook·mistakes 테스트를 다시 돌려 통과(12개, 152개), `npm run check:docs`·`npm run check:config` 통과, `scripts/audit-run . --base refs/remotes/origin/main` PASS(처음에는 가짜 프로젝트의 늘 참인 단언 하나로 FAIL, e138492에서 고침). `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-23 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-23 self-correct: nothing due
- 2026-12-23 확인 못 함: 실제 밤샘 실행에서 고정 검사가 실패해 로그가 남고 리더가 받는 것(가짜 `gh`·`claude`에 진짜 `scripts/verify`로만 확인. 리더 세션의 Read가 실행 기록 폴더를 열 수 있는 것은 이 세션에서 봄)
- 2026-12-23 확인 못 함: 실제 vitest·Gradle 실행에서 실패한 테스트 이름을 뽑는 것(출력 꼴을 옮긴 글로만 확인, 진짜 실행은 node만)
- 2026-12-23 확인 못 함: Linux(이 컴퓨터의 macOS에서만 돌림, CI가 Linux에서 돌림)
