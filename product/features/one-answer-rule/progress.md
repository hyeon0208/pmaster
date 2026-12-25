# one-answer-rule 진행 기록

T-160: 검토 답을 세는 규칙 하나로.

- 2026-12-26 task: T-160
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: 작지 않음 — 고치는 코드는 파일 하나지만 머지 관문이 세는 검토자를 정함 (by 자율 작업)
- 2026-12-26 읽은 문서: TASKS.md T-160, product/PRODUCT.md, product/features/review-answer-kept/, docs/wiki/architecture/autonomous-{review,runner}.md, docs/wiki/policy/autonomous-merge.md, pmx-run·pmx-plan·pmx-review 스킬
- 2026-12-26 확인: 이 컴퓨터의 자율 작업 검토 기록에서 센 답 109개가 모두 `REVIEW_SCHEMA`에 맞음(모두 Claude). 대화 기록이 남은 검토 세션 130개가 모두 StructuredOutput으로 답하고 그것이 마지막 말임. 외부 모델의 실제 답은 기록에 없음
- 2026-12-26 decision: Claude 검토자는 `structured_output`만 세고 글의 JSON은 세지 않음 — 의견 셋 일치, 글은 예나 초안일 수 있음 (by 자율 작업)
- 2026-12-26 decision: 정상으로 끝난 세션에는 "마지막 말" 조건을 더하지 않음 — 의견 셋 일치, Claude Code가 정상이라고 한 답임 (by 자율 작업)
- 2026-12-26 decision: 외부 모델의 형식이 틀리면 채워 주지 않고 세지 않음, 지시문에 틀리기 쉬운 것을 적음 — 의견 셋 일치 (by 자율 작업)
- 2026-12-26 decision: 형식이 틀린 답의 치명적 지적은 열린 지적으로 남김 — 의견은 2대 1로 버리자는 쪽이었으나, 지금 머지를 막는 지적이 사라지면 관문이 느슨해짐 (by 자율 작업)
- 2026-12-26 review: plan 1 reviewers, 8 findings (6 fixed)
- 2026-12-26 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-26 red: `test: one-answer-rule acceptance criteria` — 새 테스트 7개가 고치기 전 코드에서 모두 실패, 전부터 있던 11개는 통과
