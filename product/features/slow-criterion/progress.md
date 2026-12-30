# slow-criterion 진행 기록

T-242: `package.json`을 바꾼 PR이 CI를 통과하게.

- 2026-12-31 task: T-242 (bug)
- 2026-12-31 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-31 risky: 완료 판정(`scripts/lib/verify/`)의 제한 시간을 바꿈
- 2026-12-31 잰 것: 이 컴퓨터에서 `queue-next` 178초(43개 통과), 테스트 시간의 합 592초, 테스트 하나가 git을 1,063번 띄움
- 2026-12-31 review: plan 1 reviewer, 6 findings (6 fixed)
- 2026-12-31 decision: 완료 기준의 제한 시간을 기본 검사와 같은 40분으로 하고 값을 한 곳에 둠 — CI에서 얼마나 걸리는지 잰 값이 없어 20분은 다시 막힐 수 있고, 끊긴 명령은 여전히 통과가 아님. 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 새 기준의 red 확인도 기준의 명령만 같은 제한 — 같은 명령을 같은 컴퓨터에서 돌림. 복사 단계는 10분 그대로. 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 테스트를 가볍게 하거나 통과를 다시 쓰는 규칙을 줄이지 않음 — 앞은 시험하는 것이 줄고, 뒤는 PR이 자기 통과를 적을 틈이 생김. 의견 셋 일치 (by 자율 작업)
- 2026-12-31 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-31 red: 세 기준 모두 `timed out after 600s`로 실패
- 2026-12-31 iteration 1: 제한 시간을 `run.mjs`의 `LIMIT_SEC` 하나로 모아 기본 검사, 완료 기준, red 확인이 함께 씀 → 세 기준 통과 (human interventions: 0, none)
- 2026-12-31 wiki: docs/wiki/architecture/check-commands.md, docs/wiki/decisions/verify.md
- 2026-12-31 self-correct: nothing due
- 2026-12-31 확인 못 함: `package.json`을 바꾼 PR이 CI에서 정말 통과하는지, 그때 `queue-next`가 몇 분 걸리는지. 이 변경이 머지된 뒤 그런 첫 PR의 CI에서 볼 수 있음. 25분을 넘으면 테스트를 가볍게 하는 작업이 필요함
- 2026-12-31 확인 못 함: 테스트 전체와 `scripts/verify`(CI가 돌림)
- 2026-12-31 확인: 완료 기준 3개, `scripts/verify`를 쓰는 테스트 파일 55개(1,025개 통과, 1개 건너뜀), `check:docs`, `check:config`, 위키 기록 검사 통과
