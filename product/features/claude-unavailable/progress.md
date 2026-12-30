# claude-unavailable 진행 기록

T-262: 로그인이 끊기면 작업을 버리지 않고 멈춤.

- 2026-12-31 task: T-262 (bug)
- 2026-12-31 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-31 본 것: 2026-12-26의 실행에서 T-127이 03:18:11과 03:18:27에 두 번 보류되고 04:01에 최종 점검까지 끝남. 까닭은 모두 `Failed to authenticate: OAuth session expired and could not be refreshed`이고, 검토 기록에는 `terminal_reason: api_error`, `api_error_status: null`. 그 세션들의 대화 기록에는 준 글이 남아 있음(재개가 "이어서 하라"고만 해도 됨)
- 2026-12-31 decision: 로그인 오류는 1분 뒤 한 번 더 해 보고, 또 실패하면 실행을 멈춤 — 동시에 로그인을 새로 받다가 하나만 실패할 수 있고, 잘못 멈추면 밤을 잃음 (by 자율 작업)
- 2026-12-31 decision: 결제, 계정 정지, 조직의 허락 없음도 같은 방법으로 멈추고 할 일을 따로 말함 — 기다려도 풀리지 않음 (by 자율 작업)
- 2026-12-31 decision: 과부하와 네트워크 오류는 합쳐서 3시간쯤 쉬며 다시 하고, 끝내 안 되면 실행을 멈춤. 다른 세션이 답을 받고 있었으면 그 작업만 보류함 — 의견은 3시간 둘, 6시간 하나 (by 자율 작업)
- 2026-12-31 decision: 검토자도 같은 함수를 쓰고 쉰 시간을 작업의 4시간에서 뺌 — 지금은 리더가 쉰 시간만 빠져 오래 쉬면 작업이 보류됨 (by 자율 작업)
- 2026-12-31 decision: 멈춘 실행 뒤에 줄 선 작업은 전처럼 시작하지 않고 이름을 알림 — 이미 승인된 기준이라 사람만 바꿀 수 있음. 재개할 수 있게 멈춘 때에는 줄을 남길지 사람이 정함(T-263) (by 자율 작업)
- 2026-12-31 review: plan 2 reviewers, 15 findings (12 fixed)
- 2026-12-31 approved: acceptance (bug, 6 items) by 자율 작업
- 2026-12-31 구현 → 기준 6개 통과 (human interventions: 0, none)
- 2026-12-31 decision: 사용 한도를 기다린 검토자의 시간도 작업의 4시간에서 뺌 — 같은 함수가 쉰 시간과 함께 돌려주고, 리더는 전부터 그랬음 (by 자율 작업)
- 2026-12-31 남긴 것: 검토자가 주간 한도에 걸리면 실행이 멈추지 않고 답이 없는 검토가 됨. 리더가 끝난 뒤 GitHub에 닿지 못하면 전처럼 그 작업을 보류함. 네트워크가 끊긴 채 멈추면 마지막 상태를 봉인하지 못해 그 앞에서 이어질 수 있음
- 2026-12-31 wiki: docs/wiki/architecture/autonomous-sessions.md, docs/wiki/architecture/autonomous-runner.md, docs/wiki/architecture/autonomous-review.md, docs/wiki/features/autonomous-work.md, docs/wiki/decisions/autonomous-work.md
- 2026-12-31 확인 못 함: 실제 `claude -p`가 로그인 만료, 과부하, 네트워크 오류 때 내는 줄. 자율 작업 안에서는 실제 `claude`를 띄울 수 없어 2026-12-26의 기록과 공식 문서로 모양을 맞춘 가짜로만 봄
- 2026-12-31 확인 못 함: 실제 밤샘 실행에서 다시 로그인한 뒤의 재개, 영어와 중국어 글의 원어민 확인
- 2026-12-31 self-correct: nothing due
