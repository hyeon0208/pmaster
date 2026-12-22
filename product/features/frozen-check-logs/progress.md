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
