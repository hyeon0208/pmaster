# auto-env-tests 진행 기록

T-011: 자율 작업 리더 세션의 `scripts/verify`에서 stop-hook·auto-guard 테스트가 세션의 `PMX_AUTO_*` 변수를 물려받아 10개 실패(mistakes m-mxnspcvh3pa, m-mxo6tskilj8).

- 2026-12-17 task: T-011
- 2026-12-17 reviewers: 1 (by 자율 작업, 사람의 말 "검토 1")
- 2026-12-17 재현: 이 세션(PMX_AUTO_RUN·PMX_AUTO_ROLE=leader·PMX_AUTO_RUNNER=1) 그대로 `node --test 'scripts/test/*.test.mjs'` → 544개 중 10개 실패(stop-hook.test.mjs 9, auto-guard.test.mjs still-blocked: symlinks… 1)
- 2026-12-17 원인: stop-hook.test.mjs의 hook()은 `{ ...process.env }`로 stop-hook을 띄우고, stop-hook은 `PMX_AUTO_RUN`이 있고 고정 복사본이 아니면 바로 끝남(scripts/lib/stop-hook.mjs:20). auto-guard.test.mjs는 같은 프로세스에서 `checkBash`를 부르고 guard가 `process.env.PMX_AUTO_RUN`을 읽어 git config를 막음(scripts/lib/guard.mjs:545)
- 2026-12-17 decision: 두 테스트 파일 맨 위에서 `process.env`의 `PMX_AUTO_` 키를 지움(Q1 A) — 띄우는 프로세스와 같은 프로세스 안 호출을 한 번에 고침, 작업 줄의 files 두 개만 바뀜, 검사 장치(scripts/verify)는 그대로. 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 decision: 접두어 `PMX_AUTO_` 전부 지움(Q2 A) — 테스트가 필요한 값은 직접 넣고, CI·실행기와 같은 "변수 없음" 조건이 됨. 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 decision: 재현 기준은 파일마다 하나, 명령 안에서 `PMX_AUTO_RUN`·`PMX_AUTO_ROLE=leader`를 넣음(Q3 A) — CI·실행기 env에서도 고치기 전 커밋에서 실패함. 전체 테스트를 리더 env로 도는 항목(B)은 verify마다 약 76초라 뺌. `PMX_AUTO_RUNNER=1`도 넣자는 위험 관점 의견은 따르지 않음 — stop-hook·guard는 RUN·ROLE만 보아 재현에 필요 없음 (by 자율 작업)
- 2026-12-17 approved: acceptance (bug, 2 items) by 자율 작업
- 2026-12-17 red: 43f1efa `test: auto-env-tests acceptance criteria` — 두 항목 모두 실패(stop-hook 9개, auto-guard 1개). 리더 env를 명령 안에서 넣으므로 CI·실행기 env에서도 같게 실패
- 2026-12-17 fix: e886288 두 테스트 파일 맨 위에서 `PMX_AUTO_` 키를 지움. 리더 env·이 세션 그대로·실행기/CI env(`env -u PMX_AUTO_RUN -u PMX_AUTO_ROLE -u PMX_AUTO_RUNNER CI=true GITHUB_ACTIONS=true GITHUB_BASE_REF=main`)에서 두 파일 19개 모두 통과
- 2026-12-17 verify: 이 리더 세션 그대로(변수를 지우지 않고) `scripts/verify` → VERIFIED(작업 전에는 verify를 돌리지 않았고 `node --test`로 10개 실패를 봄) (base origin/main, 4 checks, 66 acceptance items, red 2개 통과, tests 580 -> 580, 증거 .pmaster/evidence/auto-env-tests/20261216-182418-518-3eac) (human interventions: 0, none)
- 2026-12-17 mistakes: m-mxnspcvh3pa, m-mxo6tskilj8에 cause를 적음(둘 다 root-test-scripts 묶음이라 같은 원인 문장). resolved로는 바꾸지 않음 — T-014 검토대로 머지 전에 main checkout의 mistakes.jsonl을 resolved로 적지 않음
- 2026-12-17 self-correct: due 묶음 중 이 작업의 원인(PMX_AUTO_* 물려받음)은 root-test-scripts(여러 원인이 섞인 묶음)와 auto-guard/still-blocked. 고침은 구조(테스트가 변수를 지움)이고 다시 생기는지는 이 기능의 두 acceptance 항목이 `verify --all`에서 매번 봄. 머지 뒤 사람이나 다음 pmx-correct가 resolved로 정함. 나머지 묶음(records-cleanup·resume-and-list red, adopt-root-package, review-unify/auto-range)은 이 작업과 무관해 그대로 둠
- 2026-12-17 남김: 다른 테스트 파일(auto.test.mjs:286, review.test.mjs:296)도 `{ ...process.env }`를 펼치지만 지금 리더 env에서 통과함 — 이 작업 범위 밖, 같은 실패가 나면 공용 테스트 도우미로 옮김
- 2026-12-17 review: pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-17 verify: 기록 커밋 뒤 이 세션 그대로 `scripts/verify` → VERIFIED (증거 .pmaster/evidence/_run/20261216-182831-990-af52), 실행기 env로 관문 형식 `scripts/verify --all --base origin/main` → VERIFIED (11 checks, 증거 .pmaster/evidence/_run/20261216-183212-323-b2fc)
- 2026-12-17 audit: `scripts/audit-run . --base origin/main` → PASS (0 findings)
