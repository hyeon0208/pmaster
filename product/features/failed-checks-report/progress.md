# failed-checks-report 진행 기록

T-088: 실패한 고정 검사를 보고서에 짧고 빠짐없이, 공개해도 안전하게 싣기.

- 2026-12-26 task: T-088
- 2026-12-26 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-088과 T-054의 기록으로 말할 수 있음 (by 자율 작업)
- 2026-12-26 decision: 보고서에는 작업마다 마지막 실패만 이름을 600자까지 싣고 앞선 실패는 커밋·판정·로그 자리만 — 의견 셋 일치, 뒤의 내역과 최종 점검이 잘리지 않아야 함 (by 자율 작업)
- 2026-12-26 decision: 싣지 못한 검사와 테스트는 개수를 적고, 로그를 남기지 못했으면 그렇게 적음 — 의견 셋 일치, 전체 이름은 로그 폴더에 있음 (by 자율 작업)
- 2026-12-26 decision: 고치는 중에 멈춘 작업은 문제 칸에 싣고 실패 개수에는 넣지 않음 — 의견 셋 일치, 작업별 내역은 PR이 있는 작업만 실음 (by 자율 작업)
- 2026-12-26 decision: 실행기가 뒤의 통과를 봤으면 옛 실패를 리더의 첫 글에서 뺌 — 의견 셋 일치, 이미 고친 문제에 시간을 쓰지 않게 함 (by 자율 작업)
- 2026-12-26 decision: 최종 점검이 가리키는 로그 폴더는 6번 제한에서 뺌 — 의견 셋 일치, 지우면 되살릴 수 없음 (by 자율 작업)
- 2026-12-26 decision: 최종 점검의 자리와 실패한 검사가 없는 멈춘 작업은 다음 작업(T-161)으로 — T-088은 실패한 검사만 다룸 (by 자율 작업)
- 2026-12-26 review: plan 2 reviewers, 18 findings (15 fixed in the plan, 1 rejected, 2 next tasks)
- 2026-12-26 approved: intent and acceptance (7 items) by 자율 작업
- 2026-12-26 approved: acceptance (bug, 7 items) by 자율 작업
- 2026-12-26 red: 일곱 항목의 명령이 모두 고치기 전 코드에서 실패(각각 동작을 보는 단언에서, safe-to-publish-2는 확인할 함수가 아직 없어서)
- 2026-12-26 fix: 최종 점검의 기록과 고치는 작업의 첫 기록이 한 객체라 통과 표시가 옮아가는 것을 구현 중에 찾아 나눔
- 2026-12-26 verify: 바꾼 모듈을 쓰는 테스트 파일 34개(584개 테스트)와 일곱 항목의 명령 통과, `npm run check:docs`·`npm run check:config` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-26 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-26 확인 못 함: 실제 밤샘 실행의 보고서와 GitHub 이슈에서 보이는 모습(가짜 `gh`·`claude`에 진짜 `scripts/verify`로만 확인)
- 2026-12-26 확인 못 함: Linux(이 컴퓨터의 macOS에서만 돌림, CI가 Linux에서 돌림)
- 2026-12-26 self-correct: nothing due
