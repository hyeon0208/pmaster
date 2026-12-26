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
