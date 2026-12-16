# prove-check-flaky progress

- 2026-12-16 task: T-021
- 2026-12-16 원인: T-009 verify에서 root-test-scripts flaky. prove-check.test.mjs:86이 공용 tmpdir의 모든 pmx-prove-* 폴더를 세어, 같은 때 다른 prove-check가 돌면 실패
- 2026-12-16 approved: acceptance (bug, 1 items) by hyeonjun
