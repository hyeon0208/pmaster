# running-ci-logs 진행 기록

- 2026-12-28 task: T-232
- 2026-12-28 reviewers: default (by hyeonjun)
- 2026-12-28 approved: acceptance (bug, 2 items) by hyeonjun
- 2026-12-28 approval: 완료 기준 2개 ("승인")
- 2026-12-28 note: 실제 CI(PR #217의 실패한 작업)에서 확인함: `gh api …/actions/jobs/<번호>/logs`는 작업 전체의 로그를 주고 끝부분은 뒷정리 글임. 마지막 `##[error]` 줄까지 자르면 실패한 단계의 끝이 남음
