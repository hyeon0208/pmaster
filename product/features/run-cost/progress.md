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
- 2026-12-31 wiki: docs/wiki/architecture/autonomous-cost.md, docs/wiki/architecture/autonomous-sessions.md, docs/wiki/architecture/autonomous-runner.md, docs/wiki/architecture/autonomous-report.md, docs/wiki/features/autonomous-work.md, docs/wiki/decisions/autonomous-work.md
- 2026-12-31 확인 못 함: 실제 `claude -p --resume`이 알리는 누적 금액. 자율 작업 안에서는 실제 `claude`를 띄울 수 없어 공식 문서로 모양을 맞춘 가짜로만 봄
- 2026-12-31 확인 못 함: 실제 밤샘 실행의 보고서에 나온 비용 줄, 영어와 중국어 글의 원어민 확인
- 2026-12-31 self-correct: nothing due
- 2026-12-31 CI 실패의 원인: `claude-unavailable.test.mjs`의 `overload-rests`. 쉰 시간을 쉬기 시작한 뒤 로그를 쓰고 나서부터 세어, CI처럼 느린 컴퓨터에서 네 번 쉬면 20ms 넘게 모자랐음. 로그를 8ms 늦추면 같은 줄에서 실패하는 것을 봄. 쉬기 시작한 때부터 시계로 재도록 고치고 테스트를 더함(로그를 25ms 늦춰도 통과)
- 2026-12-31 decision: 답을 받은 부름이 정상으로 끝나지 않았으면 금액이 늘었어도 그 세션을 "다 알지 못함"으로 셈 — 끊긴 뒤의 몫이나 저장되지 않은 금액이 말없이 빠질 수 있음. 금액을 온전히 알린 오류에도 붙지만 적은 합을 정확한 값으로 보이는 것보다 나음 (by 자율 작업)
- 2026-12-31 고치지 않음: 합과 작업마다의 금액을 따로 반올림해 1센트쯤 어긋나거나 반 센트보다 적은 합이 $0.00으로 나오는 것. 추정이라고 적혀 있고 실제 실행의 금액은 그보다 훨씬 큼
- 2026-12-31 고치지 않음: 부름마다 한 줄을 더하는 비용 파일을 따로 두고 보고서에서 세는 방법. 지금 구조로 기준을 채우고, 부름마다의 기록은 로그의 `cost`에 남김. `decide`의 의견까지 세기로 하면 다른 프로세스가 쓸 수 있는 이 방법을 다시 봄
