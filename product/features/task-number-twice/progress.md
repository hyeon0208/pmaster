# task-number-twice 진행 기록

T-086: 겹친 작업 번호 알리기.

- 2026-12-26 task: T-086
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 risky: 머지를 막는 검사(scripts/verify)가 실패시키는 것이 늘어남
- 2026-12-26 review: plan 1 reviewers, 8 findings (7 fixed)
- 2026-12-26 decision: 이 변경이 늘린 겹침만 verify가 실패시키고, 전부터 있던 것은 note로 알림 — 의견 3명 모두 같음. 겹치게 한 변경이 멈춰야 하고 상관없는 PR과 연결된 프로젝트를 막지 않음 (by 자율 작업)
- 2026-12-26 decision: `scripts/land --ci`도 최신 기준 브랜치와 합친 TASKS.md로 겹친 번호를 보고 거절함 — 지금은 겹친 작업이 다시 보기 기록 없이 올라갈 수 있음 (by 자율 작업)
- 2026-12-26 decision: 같은 작업이 두 칸에 있는 것도 똑같이 다룸, `/pmx-status`는 바꾸지 않음 — 의견 3명 모두 같음 (by 자율 작업)
- 2026-12-26 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-26 red: 새 테스트 3개 모두 실패. `scripts/verify`는 VERIFIED, `scripts/land --ci`는 겹친 T-002를 그대로 올림
- 2026-12-26 구현: `numbersUsedTwice`(verify/tasks.mjs) 하나를 `scripts/verify`와 `scripts/land --ci`가 같이 씀. `land --ci`는 충돌과 겹친 번호를 다시 보기 기록보다 먼저 봄
- 2026-12-26 decision: 겹친 T-161 가운데 나중에 들어온 것(#150, T-096에서 남긴 것)을 T-180으로 바꿈 — 먼저 들어온 쪽을 그대로 둠. T-173까지는 이 실행의 다른 브랜치가 쓰고 있어 사이를 비움 (by 자율 작업)
- 2026-12-26 decision: 실행기가 머지 직전에 번호를 다시 보는 것은 다음 작업(T-181) — 머지 관문을 바꾸는 일이라 이 버그의 범위를 넘음 (by 자율 작업)
- 2026-12-26 decision: 판정 방법과 이유를 `docs/adr/0044`에 적음 (by 자율 작업)
- 2026-12-26 확인: 새 테스트 3개와, verify·land를 돌리거나 바꾼 문서를 읽는 테스트 파일 통과, `npm run check:docs`·`npm run check:config` 통과. 지금 TASKS.md에 겹친 번호 0개
- 2026-12-26 확인 못 함: 전체 `scripts/verify`와 전체 테스트는 돌리지 않음(PR의 CI가 돌림)
- 2026-12-26 self-correct: nothing due
- 2026-12-26 note: main(#156, T-160) 위로 rebase함. `CHANGELOG.md`와 `TASKS.md`가 충돌했고 두 쪽의 줄을 모두 남김. 완료 기준은 바뀌지 않음
- 2026-12-26 확인: rebase 뒤 새 테스트 3개와 자율 작업·guard 테스트 파일 10개(226개) 통과. `shared-git-state`, `deps-limit`, `deps-limit-callers`는 돌리지 않음(CI가 돌림)
