# ci-by-time 진행 기록

- 2026-12-29 task: T-238
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 review: plan 2 reviewers, 14 findings (12 fixed)
- 2026-12-29 decision: 긴 파일의 테스트를 옮기지 않고 둘째 파일이 불러 절반을 맡음 — 옮기면 파일마다 수를 세는 검사가 지운 것으로 보고, 의견 셋이 일치함 (by 자율 작업)
- 2026-12-29 decision: 나누는 것은 CI의 나눠 돌리기에서만 — 지금 쓰는 명령이 절반만 돌고 통과하지 않게 함 (by 자율 작업)
- 2026-12-29 decision: 걸린 시간은 저장소의 표에 두고 처음 값은 이 컴퓨터에서 잼 — `.github/`를 고치지 않고, 낡아도 덜 고를 뿐 테스트는 빠지지 않음 (by 자율 작업)
- 2026-12-29 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-29 red: 세 기준의 명령이 모두 실패함(테스트 10개)
- 2026-12-29 구현: `suite-part.mjs`가 표의 시간으로 나누고, 긴 파일은 `testInTwo`로 둘이 나눔. 처음 표는 53개를 이 컴퓨터에서 셋씩 함께 돌려 재고, 나머지는 2026-12-23의 기록을 비율로 맞춤
- 2026-12-29 확인 못 함: GitHub의 컴퓨터에서 실제로 줄어든 시간 (T-239에서 잼)
- 2026-12-29 verify: 세 기준의 테스트, 시간을 재며 돌린 테스트 파일 53개, `npm run check:docs`, `npm run check:config`, `scripts/audit-run` 통과. 표로 셈한 네 몫은 1005·1005·1005·1004초로 고름(이름순으로 셈하면 가장 큰 몫이 1750초). `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-29 self-correct: nothing due
