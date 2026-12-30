# run-cost 진행 기록

T-264: 자율 작업의 비용을 바로 세기.

- 2026-12-31 task: T-264 (bug)
- 2026-12-31 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-31 본 것: 공식 문서(code.claude.com/docs/en/agent-sdk/cost-tracking)에 따르면 이어서 한 세션의 `total_cost_usd`는 2.1.277부터 앞의 금액을 포함하고, 더하면 두 번 센다. 비정상으로 끝난 세션의 마지막 결과는 0일 수 있다. 2026-12-30 실행에서 검토의 금액이 전체의 3분의 1을 넘음
- 2026-12-31 decision: 리더와 함께 실행기의 Claude 검토자, 최종 점검의 검토자도 센다. 답을 세지 않은 검토도 센다 — 한 실행에서 검토가 전체의 3분의 1을 넘었고, 리더만 보이면 적게 쓴 것으로 읽힘. 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 공개 저장소의 이슈에는 금액을 싣지 않고 이 컴퓨터의 보고서에 있다고만 적는다 — 공개는 되돌릴 수 없고 사람이 정한 적이 없음. 의견 셋 일치. 공개해도 되는지는 사람이 나중에 정할 수 있음 (by 자율 작업)
- 2026-12-31 review: plan 2 reviewers, 11 findings (9 fixed)
- 2026-12-31 approved: acceptance (bug, 4 items) by 자율 작업
- 2026-12-31 구현 → 기준 4개 통과 (human interventions: 0, none)
- 2026-12-31 decision: 답을 받았는데 금액이 늘지 않은 부름이 있는 세션은 "다 알지 못함"으로 세어 개수를 줄에 적음 — 끊긴 몫이 말없이 빠지면 적은 합이 정확한 값으로 읽힘 (by 자율 작업)
- 2026-12-31 테스트를 고침: 금액이 0, 없음, 작아짐을 보는 테스트의 가짜 검토자에게도 금액을 줌. 주지 않으면 검토자 세션도 "다 알지 못함"으로 세어짐
- 2026-12-31 wiki: docs/wiki/architecture/autonomous-sessions.md, docs/wiki/architecture/autonomous-report.md, docs/wiki/features/autonomous-work.md, docs/wiki/decisions/autonomous-work.md
- 2026-12-31 확인 못 함: 실제 `claude -p --resume`이 알리는 누적 금액. 자율 작업 안에서는 실제 `claude`를 띄울 수 없어 공식 문서로 모양을 맞춘 가짜로만 봄
- 2026-12-31 확인 못 함: 실제 밤샘 실행의 보고서에 나온 비용 줄, 영어와 중국어 글의 원어민 확인
- 2026-12-31 self-correct: nothing due
