# frozen-settings-writable 진행 기록

T-113: 고정 검사 폴더의 설정 파일을 쓸 수 있게 하기.

- 2026-12-27 task: T-113
- 2026-12-27 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: 작지 않음 — 고치는 코드는 두 줄이지만 머지를 정하는 고정 검사의 폴더에 고정 설정을 넣는 곳임 (by 자율 작업)
- 2026-12-27 decision: 있던 것을 `rmSync`(`recursive`, `force`)로 지우고 고정 설정의 내용만 새로 씀 — 권한을 물려받지 않고, 브랜치가 둔 링크를 따라가지 않고, 그 자리가 비었거나 폴더여도 됨. 의견 셋 일치 (by 자율 작업)
- 2026-12-27 decision: `CHANGELOG.md`에 `WEAKER`로 적지 않음 — 검사가 보는 내용과 통과 조건이 그대로이고, 읽기 전용은 같은 사용자의 코드가 지금도 풀 수 있음. 실수로 덮어쓴 것이 EACCES로 드러나던 효과는 잃음(CI와 같아짐). 의견 셋 일치 (by 자율 작업)
- 2026-12-27 review: plan 1 reviewers, 4 findings (3 fixed)
- 2026-12-27 approved: intent and acceptance (1 items) by 자율 작업
- 2026-12-27 approved: acceptance (bug, 1 items) by 자율 작업
- 2026-12-27 red: 새 테스트 2개가 고치기 전 코드에서 실패함. 검사할 폴더의 설정에 소유자 쓰기 권한이 없고, 고쳐 쓰기와 복사해 고치기가 모두 EACCES
- 2026-12-27 fix: `main.mjs`의 `frozenChecks`가 검사할 폴더의 `workflow.config.json`을 지우고 고정 설정의 내용만 새 파일로 씀
- 2026-12-27 verify: 완료 기준의 명령 통과(테스트 2개). 관련 테스트 파일 78개(테스트 1245개)를 함께 돌려 1242개 통과, 3개 실패. 실패의 원인은 이 변경이 아님: ① `pre-push.test.mjs` 2개는 자율 작업 세션의 `PMX_AUTO_RUN`을 hook이 보고 main push를 막아서이고, 같은 세션에서 고치지 않은 origin/main도 똑같이 실패함 ② `split-work-run.test.mjs`의 `one-merge` 1개는 컴퓨터가 바쁠 때(부하 60쯤) 20초 기다림을 넘김. 그 파일만 다시 돌리면 58개 모두 통과. `check:docs`·`check:config`·`check:skills` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음, PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-27 확인 못 함: 실제 밤샘 실행의 고정 검사 (임시 저장소와 가짜 검사 스크립트로만 확인. 지금 도는 실행은 시작할 때의 옛 실행기를 씀)
- 2026-12-27 확인 못 함: Windows에서의 권한 동작 (macOS에서만 돌림)
- 2026-12-27 self-correct: nothing due
- 2026-12-27 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
