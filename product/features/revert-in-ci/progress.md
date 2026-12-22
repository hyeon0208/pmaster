# revert-in-ci 진행 기록

T-074: CI에서는 되돌리기 예외 끄기.

- 2026-12-23 task: T-074
- 2026-12-23 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-074와 사람이 시작할 때 한 말로 말할 수 있음 (by 자율 작업)
- 2026-12-23 size: 작지 않음 — 줄 수는 적지만 검사가 무엇을 통과시키는지를 바꿈 (by 자율 작업)
- 2026-12-23 decision: CI에서는 정확한 되돌리기도 예외 없이 실패시킴 — 사람이 시작할 때 정함 (by 자율 작업)
- 2026-12-23 decision: `GITHUB_ACTIONS`나 `CI`에 값이 있으면 CI로 봄 — 의견 셋 일치, 잘못 알아봐도 거절하는 쪽 (by 자율 작업)
- 2026-12-23 decision: 거절할 때 되돌린 커밋, 변수 이름, 사람이 확인할 것을 한 문장으로 말함 — 의견 셋 일치 (by 자율 작업)
- 2026-12-23 decision: 사람의 로컬 실행에서는 예외를 유지하고 CI는 다르다고 적음 — 의견 셋 일치, PR 없이 합치는 프로젝트에는 이 길뿐 (by 자율 작업)
- 2026-12-23 decision: 보고서의 되돌리기 줄을 세 언어 모두 고침 — 의견 셋 일치, 지금 문장은 틀린 말이 됨 (by 자율 작업)
- 2026-12-23 decision: CI의 정확한 되돌리기에는 "Restore the tests" 대신 까닭 문장을 보이고, 까닭을 찾을 때는 작업 폴더의 새 파일을 보지 않음 — 기획 검토자가 찾음, CI의 `tee audit-run.txt`로 재현함 (by 자율 작업)
- 2026-12-23 review: plan 1 reviewer, 7 findings (6 fixed in the plan, 1 next task)
- 2026-12-23 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-23 approved: acceptance (bug, 4 items) by 자율 작업
- 2026-12-23 red: `test: revert-in-ci acceptance criteria` 커밋에서 네 항목 모두 동작을 보는 단언에서 실패(테스트 6개 가운데 5개: CI에서 VERIFIED가 나옴, 까닭 문장이 없음, 보고서 줄이 다름). 나머지 1개는 보통 테스트 삭제에 문장이 붙지 않는지 보는 것이라 그때도 통과
- 2026-12-23 fix: `revertExceptionAllowed`가 CI 변수도 보고, 거절한 까닭은 `refusedRevert`가 두 검사에 같은 문장으로 줌. 보고서의 되돌리기 줄(세 언어), `docs/topics/autonomous-work.md`, `CHANGELOG.md`도 고침
- 2026-12-23 확인: 고친 곳 여섯 군데를 복사본에서 하나씩 되돌려 보니 모두 이 기능의 테스트가 잡음
- 2026-12-23 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-23 확인 못 함: 실제 GitHub에서 Revert 버튼으로 연 PR의 CI 화면과, 보호 설정을 잠시 끄고 합치는 과정(임시 저장소에서 CI 변수를 주어 확인)
- 2026-12-23 확인 못 함: 중국어·영어 보고서 문장의 자연스러움(원어민 확인 없음)
- 2026-12-23 verify: 관련 테스트 193개 통과(실패 0), 그 가운데 63개는 CI 변수를 준 채로도 통과. `npm run check:docs`·`npm run check:config` 통과, `scripts/audit-run . --base refs/remotes/origin/main` PASS. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-23 self-correct: nothing due
