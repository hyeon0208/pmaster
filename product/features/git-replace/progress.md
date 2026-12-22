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
