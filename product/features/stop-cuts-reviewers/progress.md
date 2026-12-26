# stop-cuts-reviewers 진행 기록

T-099: 정지하면 도는 검토자도 바로 끊기.

- 2026-12-27 task: T-099
- 2026-12-27 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: small — `review.mjs`와 `main.mjs`에 이미 있는 정지 확인을 넘기는 몇 줄만 바뀜. 답을 세는 규칙과 머지 관문은 그대로임 (by 자율 작업)
- 2026-12-27 decision: 검토자도 리더와 같은 방법(5초마다 확인, SIGTERM, 10초 뒤 SIGKILL)으로 끊음 — 이미 쓰는 방법이고 새 규칙이 필요 없음 (by 자율 작업)
- 2026-12-27 decision: 끊긴 검토는 답 없음으로 두고, 이어서 하면 그 커밋의 모든 자리를 다시 검토함 — 이어 가는 실행기는 직접 받은 답만 세는 지금 규칙 그대로이고, 먼저 온 치명적 지적은 열린 채 남음 (by 자율 작업)
- 2026-12-27 decision: 바깥 모델(Codex 등)의 호출은 이번에 끊지 않고 T-198로 남김 — 제한이 10분이고, 끊긴 것을 실패로 적지 않는 일까지 함께 고쳐야 함 (by 자율 작업)
- 2026-12-27 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-27 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-27 red: 새 테스트 5개가 고치기 전 코드에서 모두 실패. 4개는 검토자가 끊기지 않고 30초 뒤 스스로 답했고, 1개는 한도가 풀리자 정지 뒤에도 다시 시작함
- 2026-12-27 fix: `reviewCommit`이 `ctx.shouldStop`을 세션(`runClaude`)과 한도 기다리기(`runWithLimits`)에 넘기고, 실행기는 작업의 검토와 최종 점검 모두에서 그것을 줌
- 2026-12-27 확인: 새 테스트 5개 통과. 끊기만 재면 정지를 본 뒤 0.1초쯤(확인 간격 5초를 더해 5.1초)
- 2026-12-27 확인 못 함: 실제 `claude` 검토자와 실제 밤샘 실행에서 정지하는 것 (가짜 `gh`·`claude`로만 확인)
- 2026-12-27 verify: 완료 기준 3개의 테스트, 실행기와 검토를 다루는 테스트 파일 442개 테스트, `check:docs`·`check:config`·`check:skills` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-27 self-correct: nothing due
- 2026-12-27 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
