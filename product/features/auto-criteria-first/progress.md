# auto-criteria-first 진행 기록

T-045: 자율 작업이 끝에서 되돌아가거나 엉뚱하게 멈추지 않게.

- 2026-12-20 task: T-045
- 2026-12-20 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-20 작은 기능: 실행기 한 곳(`scripts/lib/auto/`)의 판정 순서와 비교 규칙, 새 API·표·라이브러리 없음 (버그 순서로 진행)
- 2026-12-20 review: plan 1 reviewers, 7 findings (6 fixed)
- 2026-12-20 decision: 승인된 기준은 파일마다 처음 본 때 저장하고 새 파일은 첫 머지 관문까지만 받음 — 의견 셋 모두 머지 관문에서만 저장하는 안을 반대, 위험 관점과 기획 검토자가 통과했을 때도 저장하라고 함(나머지 둘은 걸렸을 때만, 같은 안을 다음 단계로 꼽음), 몇 줄로 됨 (by 자율 작업)
- 2026-12-20 decision: git 설정 비교에서는 branch.<이름>.remote=origin과 merge=refs/heads/… 두 가지만 뺌 — T-045의 말 그대로, 의견 셋 일치 (by 자율 작업)
- 2026-12-20 decision: 같은 기준 문제 3번이면 보류 — 다른 단계와 같음, 의견 셋 일치 (by 자율 작업)
- 2026-12-20 decision: 기준이 틀렸으면 리더가 BLOCKED로 멈춤 — 사람 없이 기준을 바꾸지 않음, 기획 검토자의 추천 (by 자율 작업)
- 2026-12-20 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-20 red: 세 항목 모두 실패(바뀐 기준에도 고정 검사기가 돎, 추적 줄이 비교에 듦, 글에 규칙 없음). 위험한 설정 비교 테스트 하나는 지금도 통과(그대로 지켜야 할 동작)
- 2026-12-20 fix: 2002b66 기준 판정(`criteriaFacts`·`criteriaReasons`)을 고정 검사기 전과 머지 직전에 같이 씀, `gitConfigPrint`가 branch 추적 항목을 뺌, 리더가 받는 모든 글에 규칙. `scripts/test/auto*.test.mjs` 53개 통과
- 2026-12-20 verify: 2002b66에서 `NODE_OPTIONS=--v8-pool-size=0 scripts/verify --all --base origin/main` → VERIFIED (11 checks, 130 acceptance items, red 3개 통과, tests 660 -> 671, 증거 .pmaster/evidence/auto-criteria-first/20261220-035905-549-d7bb), `scripts/audit-run . --base origin/main` → PASS (human interventions: 0, none)
- 2026-12-20 환경: verify는 T-029에서 본 Node 25.8.0 멈춤(T-042·T-043)을 피하려고 처음부터 위 옵션으로 돌림. 옵션 없이는 돌리지 않음
- 2026-12-20 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-20 self-correct: nothing due
- 2026-12-20 확인 못 함: 실제 밤샘 실행에서 먼저 하는 기준 판정과 추적 설정을 뺀 비교(이번 실행은 시작 때 고정한 옛 실행기가 판정함). 가짜 gh·claude·고정 검사기로만 확인
- 2026-12-20 확인 못 함: 새 테스트가 Linux CI에서 통과하는지(이 컴퓨터는 macOS)
