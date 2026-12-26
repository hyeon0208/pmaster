# closed-stays-closed 진행 기록

T-173: 닫힌 치명적 지적이 같은 커밋에서 다시 열리지 않게 하기.

- 2026-12-27 task: T-173
- 2026-12-27 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: 작지 않음 — 고치는 코드는 적지만 머지 관문이 지적을 닫는 규칙을 바꿈 (by 자율 작업)
- 2026-12-27 읽은 문서: TASKS.md T-173, product/PRODUCT.md, product/features/one-answer-rule/, docs/wiki/architecture/autonomous-*.md 8개, docs/wiki/policy/autonomous-merge.md, pmx-run·pmx-plan·pmx-review 스킬
- 2026-12-27 decision: 같은 커밋에서 앞 회차에 닫힌 것을 인정하고, 닫힌 것을 매 회차 다시 묻지 않음 — 의견 셋 일치. 다시 물으면 검토자가 하나만 빠뜨려도 도로 열림 (by 자율 작업)
- 2026-12-27 decision: 닫힘은 지금 커밋의 것만, "아직 열림"은 어느 커밋의 것이든 셈 — 리더가 옛 커밋으로 되돌리면 옛 닫힘이 되살아날 수 있음(의견 둘이 찾음) (by 자율 작업)
- 2026-12-27 decision: 검토자에게 묻는 목록과 머지 관문이 같은 검토 목록을 씀 — 의견 셋 일치. 다르면 재개 뒤 아무도 묻지 않는 지적이 계속 막음 (by 자율 작업)
- 2026-12-27 decision: 닫힌 지적을 참고로 보여 주는 것은 하지 않고 위키의 한계에 적음 — 의견 셋 모두 이번에 꼭 필요하다고 하지 않음 (by 자율 작업)
- 2026-12-27 review: plan 1 reviewers, 4 findings (4 fixed)
- 2026-12-27 decision: CHANGELOG에 `WEAKER`로 적음 — 전에는 막히던 머지가 열림 (by 자율 작업)
- 2026-12-27 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-27 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-27 red: 새 테스트 3개가 고치기 전 코드에서 모두 실패(완료 기준의 명령 3개가 모두 1로 끝남). `review-answer-kept.test.mjs`의 전부터 있던 22개는 통과
- 2026-12-27 fix: `gate.mjs`의 `openCriticals`가 회차 번호로 마지막 닫힘과 마지막 "아직 열림"을 견줌. `main.mjs`의 `reviewsNow` 하나로 검토자에게 묻는 목록과 관문의 검토 목록을 만듦
- 2026-12-27 verify: 완료 기준 3개의 명령 통과. 실행기·작업 목록·변경 기록·위키를 다루는 테스트 파일 68개(테스트 1078개) 모두 통과. `check:docs`·`check:config`·`check:skills` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음, PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-27 확인 못 함: 실제 밤샘 실행에서 같은 커밋을 여러 회차 검토하는 것과 재개 뒤 다시 묻는 것 (가짜 `gh`·`claude`로만 확인)
- 2026-12-27 self-correct: nothing due
- 2026-12-27 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
