# auto-criteria-guard 진행 기록

T-046: 승인된 완료 기준을 고치려 하면 바로 막기.

- 2026-12-22 task: T-046
- 2026-12-22 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-22 작은 기능: guard 한 곳(`scripts/lib/guard.mjs`)의 막기 규칙, 새 API·표·라이브러리 없음
- 2026-12-22 decision: 결과가 승인본과 같은 쓰기는 허락, 계산 못 하면 막음 — 되돌리는 쓰기까지 막으면 한 바퀴를 또 잃음, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 기준 브랜치가 없거나 git이 실패하면 막지 않음 — 실행기 판정이 남고 잘못 막으면 작업이 멈춤, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 아직 커밋 안 한 main 파일의 main 항목 바꾸기·빼기는 막고 새 항목은 허락 — 실행기 withMain 규칙과 같음, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: PMX_AUTO_RUN이 있는 모든 세션에 적용, 실행기 조상 확인은 쓰지 않음 — 막는 규칙이라 필요 없음, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 결과를 계산 못 하는 도구(NotebookEdit, MCP 쓰기)는 승인된 파일이면 막음 — 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 승인본은 실행기가 run.json에 저장한 값을 먼저 쓰고 없으면 git 기록 — 기준 커밋을 고쳐 써도 실행기와 같은 값, 기술·위험 의견 (by 자율 작업)
- 2026-12-22 decision: 막는 글에 파일, 승인본 출처(커밋), Bash로 바꿔도 실행기가 돌려보냄, 되돌리는 법, BLOCKED를 적고 승인본 전문은 싣지 않음 — 의견 셋 (by 자율 작업)
- 2026-12-22 review: plan 1 reviewers, 7 findings (6 fixed)
- 2026-12-22 decision: criteriaFacts와 승인본 계산을 scripts/lib/auto/criteria.mjs로 옮겨 실행기와 guard가 같은 함수를 부르고, guard는 쓰기 결과를 "커밋 하나 더"로 넘김 — 임시 git 객체로 main.mjs를 부르는 안은 guard가 키·GitHub 모듈을 읽고 서로 읽는 구조가 됨, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: guard는 run.json의 저장 승인본을 믿고, 재개 때 run.json을 다시 읽는 위험은 TASKS.md에 따로 적음 — guard가 이미 그 폴더 쓰기를 막고 이번 변경 전부터 있던 길, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 approved: intent and acceptance (6 items) by 자율 작업
- 2026-12-22 red: 433fc17에서 여섯 항목 모두 guard 쪽 단언에서 실패(guard가 아무것도 막지 않음). lock-matches-runner의 실행기 쪽 판정은 그때도 기대값대로
- 2026-12-22 fix: fe495a1 criteriaFacts·acceptanceFacts·mainItems·withMain을 `scripts/lib/auto/criteria.mjs`로 옮기고(실행기는 다시 내보냄) "커밋 하나 더" 읽기를 더함, guard가 자율 작업 세션의 acceptance.json 쓰기를 그 함수로 판정. 작업 중 이 세션의 guard(프로젝트 hook)가 반쯤 고친 guard.mjs를 읽어 파일 도구를 모두 막았고, 남은 수정을 한 번에 넣어 풀림
- 2026-12-22 verify: fe495a1에서 `NODE_OPTIONS=--v8-pool-size=0 scripts/verify` → VERIFIED (4 checks, 168 acceptance items, red 6개 통과, tests 732 -> 738, 증거 .pmaster/evidence/auto-criteria-guard/20261221-201459-103-84c8), `scripts/audit-run . --base refs/remotes/origin/main` → PASS (human interventions: 0, none)
- 2026-12-22 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-22 self-correct: nothing due
- 2026-12-22 확인 못 함: 실제 리더 세션에서 승인된 기준을 바꾸는 Edit가 막히는 것(바뀔 위험 때문에 시험하지 않음). 이 작업 폴더의 guard가 이 세션의 프로젝트 hook으로 도는 것과, 그 guard를 이 작업의 acceptance.json에 직접 돌려 막는 것(exit 2)만 확인. 실행기가 저장한 승인본이 출처인 다음 회차도 테스트로만 확인
- 2026-12-22 frozen checks: cc45347에서 고정 verify INCONCLUSIVE(root-test-scripts flaky: 실패 뒤 재실행 통과), audit PASS. 실패한 테스트의 로그는 실행기가 검사 worktree와 함께 지워 볼 수 없음
- 2026-12-22 가정과 시도: (가정) 이 작업의 새 테스트가 불안정하거나, 새 guard 규칙이 다른 테스트를 바꿈 → 같은 커밋에서 `npm run test:scripts` 2번(701개 통과), 고정 복사본의 `scripts/verify --all`을 실행기처럼 깨끗한 worktree에서 2번(한 번은 전체 테스트를 동시에 하나 더 돌려 부하를 키움) 모두 root-test-scripts 통과. 새 테스트는 자기 임시 폴더·PMX_AUTO_HOME만 쓰고 시간 단언이 없음, 새 guard 규칙은 PMX_AUTO_RUN이 있는 세션의 acceptance.json 쓰기에서만 돎(다른 테스트가 그런 호출을 하지 않음). 부하에 민감한 시간 단언(verify-hung-check, protected-approve)이 후보지만 확인 못 함. 원인을 찾을 수 있게 실행기가 실패 로그를 남기는 일은 TASKS.md T-054
- 2026-12-22 확인 못 함: 고정 검사의 root-test-scripts flaky 원인(로그 없음, 다섯 번 재현 시도 모두 통과)
