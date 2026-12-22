# no-output-failure 진행 기록

T-041: 출력이 없는 실패를 원인별로 구분하기.

- 2026-12-22 task: T-041
- 2026-12-22 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-22 측정: adopt-root-package 꼴의 명령(`node --test … | grep -qE …`)을 테스트가 실패할 때와 파일이 로드되지 않을 때 각각 돌려 봄 — 둘 다 종료 코드 1, 출력 0바이트. 종료 코드로는 원인을 나눌 수 없음
- 2026-12-22 버그 순서로 진행(작업 종류: bug, 작은 기능 길 없음)
- 2026-12-22 review: plan 1 reviewers, 7 findings (7 fixed)
- 2026-12-22 decision: 출력 없는 실패는 서명 `<이름>: no output`(종료 코드 없음)으로 따로 세고 STOP 상한은 2×maxSameFailure — 너무 일찍 멈추는 문제를 풀면서 출력을 삼켜 STOP을 피하는 길을 만들지 않음, 종료 코드를 바꿔 횟수를 되돌리지 못하게. decide 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 출력 없는 실패는 실수 기록에 줄을 만들지 않음 — 원인이 다른 실패가 한 묶음이 되어 self-correct가 엉뚱한 검사를 만듦, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 새 기준에서 출력을 삼키는 명령은 막지 않고 verify 안내와 product/README.md 한 줄로 알림 — 정규식으로 셸 꼴을 다 막지 못하고 상한 두 배로 STOP을 피하지 못함, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: main의 adopt-root-package `grep -q` 기준 5개는 바꾸지 않고 TASKS.md에 사람 결정 작업으로 남김 — 승인된 기준은 사람만 바꿈, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 approved: acceptance (bug, 4 items) by 자율 작업
- 2026-12-22 red: 네 항목 모두 실패 확인 — 3번째 실행에 빈 서명 'acceptance f/x: '로 STOP, 안내 없음, 'check root-check-docs: ' 실수 줄 생김, failureOf 없음
- 2026-12-22 fix: signature.mjs에 failureOf(출력 → 이유 → 출력 없는 실패 '<이름>: no output'), main.mjs가 출력 없는 실패의 STOP 상한을 2×maxSameFailure로, 실수 기록에서 뺌, 보고에 printed nothing (exit N) 안내. 출력 없는 실패를 고정 입력으로 쓰던 기존 테스트 2파일(mistakes, verify-acceptance)은 단언은 그대로 두고 명령이 실패 이유를 출력하게 바꿈. 문서: ADR 0016, configuration.md, how-it-works 3개, product/README.md, TASKS.md T-057
- 2026-12-22 verify: 2d8082f에서 `scripts/verify` → VERIFIED (4 checks, 177 acceptance items, red 4개 통과, tests 747 -> 751, 증거 .pmaster/evidence/no-output-failure/20261222-000749-052-a605), `scripts/audit-run . --base origin/main` → PASS. 처음 전체 테스트에서 실패 1건(verify-acceptance의 'items implemented one by one…'이 출력 없는 `test -f`로 3번 STOP을 확인) — 단언은 두고 명령이 이유를 출력하게 고침 (human interventions: 0, none)
- 2026-12-22 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-22 self-correct: nothing due
- 2026-12-22 decision: 증거 정리 수(max(5, maxSameFailure))는 그대로 — 두 배로 늘리면 main의 승인된 기준 records-cleanup/evidence-pruned가 깨짐. maxSameFailure 4 이상에서 두 배 상한은 저장된 횟수로만 닿는다는 한계를 ADR 0016·0004에 적음. AGENTS.md 규칙 표, CHANGELOG도 고침 (by 자율 작업)
- 2026-12-22 verify: 753861f에서 `scripts/verify` → VERIFIED (4 checks, 177 acceptance items, red 4개 통과, tests 747 -> 751, 증거 .pmaster/evidence/_run/20261222-002334-466-6fac), `scripts/audit-run . --base origin/main` → PASS (human interventions: 0, none)
