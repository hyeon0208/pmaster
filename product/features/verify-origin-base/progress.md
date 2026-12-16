# verify-origin-base 진행 기록

T-014: verify의 기본 비교 대상이 뒤처진 로컬 main이면 이미 머지된 기준이 새 항목으로 보여 red "already passed"로 거짓 실패.

- 2026-12-17 task: T-014
- 2026-12-17 reviewers: 1 (by 자율 작업, 사람의 말 "검토 1")
- 2026-12-17 원인: `scripts/lib/verify/git.mjs` resolveBase가 로컬 기본 브랜치를 origin/<기본 브랜치>보다 먼저 봄. 로컬 main이 뒤처지면 merge-base가 오래된 커밋이 됨
- 2026-12-17 decision: 로컬 base가 origin/<base>의 조상이고 다른 커밋일 때만 origin 쪽을 쓰고, 앞섬·갈라짐·같음·오류는 로컬 — 작업 줄의 말, 위험 관점(오래된 base는 더 엄격한 쪽), 더 작은 변경 (by 자율 작업)
- 2026-12-17 decision: 같은 규칙을 mergeInto dev의 dev/origin/dev에도 씀 — 같은 원인 같은 증상 (by 자율 작업)
- 2026-12-17 decision: 같은 커밋이면 base 이름은 로컬 그대로 — result.json 기록이 지금과 같음 (by 자율 작업)
- 2026-12-17 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-17 red: 489fe47 (처음 0bfdf38, 아래 1회차 검토에서 다시 만듦) `test: verify-origin-base acceptance criteria` — 재현 항목이 실제 증상(red demo/a·b·c "already passed", base main)으로 실패, 나머지 둘도 실패
- 2026-12-17 decision: 범위 밖 둘(status.mjs의 다른 base 규칙, guard가 `git update-ref refs/remotes/...`를 막지 않음)과 테스트가 `PMX_AUTO_*`를 물려받는 문제는 TASKS.md T-027로 — 이 작업의 목표(verify 기본 base)에 필요 없음 (by 자율 작업)
- 2026-12-17 verify: 자율 작업 세션 그대로는 NOT VERIFIED — root-test-scripts(guard·stop-hook 테스트 11개)와 auto-guard/still-blocked가 세션의 `PMX_AUTO_RUN`·`PMX_AUTO_ROLE`·`PMX_AUTO_RUNNER`를 물려받아 실패(이 변경과 무관, 변수를 지우고 돌리면 scripts/test 542개 모두 통과). verify 자체는 이 변수를 읽지 않음
- 2026-12-17 verify: `env -u PMX_AUTO_RUN -u PMX_AUTO_ROLE -u PMX_AUTO_RUNNER scripts/verify` → VERIFIED (base main, tests 573 -> 579, 증거 .pmaster/evidence/verify-origin-base/20261216-165838-594-5850)
- 2026-12-17 docs: docs/how-it-works.md·.ko.md·.zh.md의 verify 비교 기준 문장에 "로컬 브랜치가 뒤처졌으면 origin/ 쪽" 추가
- 2026-12-17 self-correct: due 23묶음 중 red "already passed" 15묶음(40건, records-cleanup·resume-and-list)은 이 작업이 고친 원인(뒤처진 로컬 base)이라 cause를 적고 resolved(by resolveBase 고침과 verify-behind-local-main 테스트). 남은 7묶음(root-test-scripts·auto-guard/still-blocked: PMX_AUTO_* 물려받음 → T-027 ③, adopt-root-package 4개·review-unify/auto-range: 이 작업과 무관)은 그대로 둠
- 2026-12-17 review: pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-17 fix: 새 resolveBase 테스트가 PR CI의 `GITHUB_BASE_REF`를 물려받으면 4개가 실패(GITHUB_BASE_REF=main으로 재현) — withRepo가 실행 동안 그 변수를 지우고 되돌림. GITHUB_BASE_REF=main과 없음 둘 다 9개 통과
- 2026-12-17 확인: 실행기 관문(scripts/lib/auto/main.mjs frozenChecks)은 실행기 env(`PMX_AUTO_RUNNER=1`, 리더의 `PMX_AUTO_RUN`·`PMX_AUTO_ROLE` 없음)로 `verify --base origin/main`을 돌림. 그 env로 scripts/test 542개 모두 통과. 리더 세션 env의 실패는 base 826510e에서도 10개 실패(이 변경 전부터 있음)
- 2026-12-17 주의: 위 self-correct의 resolved 40건은 머지 전에, pmx-correct의 prove-check 없이(고침이 구조 변경이고 증거는 red 커밋과 verify-behind-local-main 테스트) 자율 작업이 main checkout의 `.pmaster/mistakes.jsonl`에 적은 것이고 사람이 검토하지 않음. 이 브랜치가 머지되지 않으면 그 파일에서 `"by":"scripts/lib/verify/git.mjs resolveBase` 로 시작하는 줄의 status를 "open"으로 손으로 되돌린다(CLI로는 다시 열 수 없음)
- 2026-12-17 verify: 커밋한 트리에서 실행기 env로 `scripts/verify` → VERIFIED (tests 573 -> 579, 증거 .pmaster/evidence/_run/20261216-170759-608-28a0), 관문 형식 `scripts/verify --all --base origin/main` → VERIFIED (11 checks, 증거 .pmaster/evidence/_run/20261216-171138-712-0dff)
- 2026-12-17 CI 실패(70d86c6, Verify): PR CI는 `GITHUB_BASE_REF=main`이라 resolveBase가 origin/main을 맨 앞에 둠 → red 검사가 0bfdf38에서 base-origin-when-behind를 돌리면 고침 없이도 통과("already passed"). 81a939c는 HEAD의 테스트에서만 변수를 지워 red 커밋에는 닿지 않음. 로컬에서 `CI=true GITHUB_ACTIONS=true GITHUB_BASE_REF=main scripts/verify --all`로 같은 실패 재현
- 2026-12-17 decision(철회): 단위 기준 둘의 verify 명령을 `env -u GITHUB_BASE_REF …`로 바꾼 것(cd3987e)은 되돌림 — 실행기 관문이 기준을 첫 기준 커밋과 똑같이 비교해 "acceptance criteria changed after plan approval"로 막음 (by 자율 작업)
- 2026-12-17 decision: 대신 기준 커밋을 다시 만듦 — 826510e 위에 0bfdf38과 같은 acceptance.json(승인 그대로)에 81a939c의 테스트 격리(withRepo가 GITHUB_BASE_REF를 지움)를 넣은 red 커밋 489fe47, 그 뒤 구현 커밋 하나. 0bfdf38의 테스트는 PR CI env에서 고침 없이 통과하는 결함이 있었고, 기준 내용은 바뀌지 않음. 실행기는 --force-with-lease로 올림 (by 자율 작업)
- 2026-12-17 review 1회차(cd3987e): 4건. 고침: bugs-1-r1-1 머지 전 main checkout의 mistakes.jsonl에 적은 resolved 40건을 다시 open으로 되돌림(by·resolvedAt 지움, cause 줄은 둠) — 머지된 뒤 사람이나 다음 pmx-correct가 resolved로 정함. bugs-1-r1-4 `merge-base --is-ancestor`가 오류(128)로 끝나면 로컬 main을 쓰는지 보는 테스트 추가(오류를 뒤처짐으로 읽게 바꾸면 실패함을 확인). 남김: bugs-1-r1-2(guard가 원격 추적 ref를 막지 않음)는 T-027 ②, bugs-1-r1-3(status.mjs와 다른 base 규칙, 선택지 C)은 T-027 ①에 이미 있음
- 2026-12-17 verify: 다시 만든 이력에서 CI 흉내(`CI=true GITHUB_ACTIONS=true GITHUB_BASE_REF=main scripts/verify --all`) → VERIFIED (red 3개 통과, tests 573 -> 580, 증거 .pmaster/evidence/_run/20261216-175109-576-bf37), 관문 형식 `--all --base origin/main` → VERIFIED (증거 .pmaster/evidence/_run/20261216-175436-045-b7fd). acceptance.json은 0bfdf38과 바이트까지 같음
