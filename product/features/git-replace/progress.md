# git-replace 진행 기록

T-051: git replace로 검사가 보는 내용을 바꾸지 못하게 하기.

- 2026-12-23 task: T-051
- 2026-12-23 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-051, 시작 화면의 이유, T-037 기록(`product/features/exact-base-ref/`)으로 말할 수 있음 (by 자율 작업)
- 2026-12-23 size: 작지 않음 — 줄 수는 적지만 검사와 비밀 검사, 판정 절차를 바꿈 (by 자율 작업)
- 2026-12-23 decision: git replace는 읽는 쪽에서 무시하고 guard는 그대로 둠 — 의견 셋 일치, guard는 스크립트 안의 git을 못 봄 (by 자율 작업)
- 2026-12-23 decision: 변수는 `scripts/lib/verify/git.mjs`가 불려올 때 한 번 넣고 있던 값도 덮어씀 — 의견 셋 일치, 부르는 곳마다 넣으면 새 코드가 빠뜨림 (by 자율 작업)
- 2026-12-23 decision: 옛 방식인 grafts 파일도 함께 끔 — 의견 셋 일치, 같은 구멍이고 한 줄 (by 자율 작업)
- 2026-12-23 decision: `scripts/check-secrets`도 두 변수로 함께 고침 — 의견 셋 일치, 올라간 비밀은 되돌릴 수 없음 (by 자율 작업)
- 2026-12-23 decision: judge는 명령마다 `git --no-replace-objects`, 하위 프로젝트를 고르는 diff에는 `GIT_GRAFT_FILE`도 — 의견 셋 일치 (by 자율 작업)
- 2026-12-23 decision: 리더 세션 동안 replace 표시나 grafts 파일이 달라지면 git 설정 변경처럼 보류하고 실행을 멈춤, 자동으로 지우지 않음 — 두 번 물음(questions.md, questions-2.md). 사람의 다음 커밋이 main의 파일을 지울 수 있음을 확인한 뒤 의견 셋 일치 (by 자율 작업)
- 2026-12-23 decision: `scripts/review`가 검토자에게 주는 글에 두 변수를 export하는 줄을 넣음 — 기획 검토자가 찾은 같은 구멍 (by 자율 작업)
- 2026-12-23 review: plan 1 reviewer, 9 findings (6 fixed in the plan, 1 by decide, 2 next task)
- 2026-12-23 approved: intent and acceptance (8 items) by 자율 작업
- 2026-12-23 approved: acceptance (bug, 8 items) by 자율 작업
- 2026-12-23 red: e544c46 `test: git-replace acceptance criteria`에서 여덟 항목 모두 동작을 보는 단언에서 실패(테스트 11개 가운데 10개: 고정 검사 폴더에 나쁜 파일이 없음, 다음 작업이 바뀐 파일로 시작함, verify가 VERIFIED, judge가 작업자의 도구를 꺼냄, 비밀 검사가 통과함 등). 나머지 1개는 원래 있던 표시로 멈추지 않는지 보는 것이라 그때도 통과. 두 변수를 물려받은 채 돌려도 같은 10개가 실패
- 2026-12-23 fix: `REAL_COMMITS`를 `verify/git.mjs`가 불려올 때 환경에 넣고, `check-secrets`·`scripts/review`의 검토자 글·judge.md도 같은 값을 씀. 실행기는 리더 세션 앞뒤로 `gitMarks`를 견줌. 의견 둘이 권한 `git rev-parse --git-path info/grafts`는 `GIT_GRAFT_FILE`을 그대로 답하므로 쓰지 않고 `--git-common-dir`에서 경로를 만듦
- 2026-12-23 확인: 고친 곳 열 군데를 복사본에서 하나씩 되돌려 보니 모두 이 기능의 테스트가 잡음
- 2026-12-23 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-23 확인 못 함: 실제 밤샘 실행에서의 동작(가짜 `gh`·`claude`로만 확인. 이번 실행은 시작 때 고정한 옛 실행기가 판정함)
- 2026-12-23 확인 못 함: 판정 AI와 대화 창의 검토자가 적힌 명령을 실제로 그대로 따르는지(적힌 명령만 테스트가 돌림)
- 2026-12-23 확인 못 함: 중국어·영어 이유 글의 자연스러움(원어민 확인 없음)
- 2026-12-23 verify: 이 기능의 테스트 11개를 포함한 관련 테스트 611개 가운데 610개 통과. 실패 1개(`cross-review.test.mjs`의 criterion 3)는 codex가 깔린 이 컴퓨터에서 main의 코드로도 똑같이 실패함(T-078). `npm run check:docs`·`npm run check:config` 통과, `scripts/audit-run . --base refs/remotes/origin/main` PASS. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-23 self-correct: nothing due
