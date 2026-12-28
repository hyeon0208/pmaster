# running-ci-logs 진행 기록

- 2026-12-28 task: T-232
- 2026-12-28 reviewers: default (by hyeonjun)
- 2026-12-28 approved: acceptance (bug, 2 items) by hyeonjun
- 2026-12-28 approval: 완료 기준 2개 ("승인")
- 2026-12-28 note: 실제 CI(PR #217의 실패한 작업)에서 확인함: `gh api …/actions/jobs/<번호>/logs`는 작업 전체의 로그를 주고 끝부분은 뒷정리 글임. 마지막 `##[error]` 줄까지 자르면 실패한 단계의 끝이 남음
- 2026-12-28 approval: 기준 log-as-before를 바꿈: 지금 쓰는 명령이 준 로그도 마지막 오류 줄까지 줌 ("함께 고침"). 검토에서 찾음: 실제 실패한 CI 4건(실행 52171673117, 52297629721, 52166821877, 52301359614) 모두 `--log-failed`의 마지막 6,000자에 오류 줄이 없었음
- 2026-12-28 review: code 2 reviewers, 5 findings (2 fixed)
- 2026-12-29 self-correct: nothing due
- 2026-12-29 re-review: CLEAR (content:987873093efa)
