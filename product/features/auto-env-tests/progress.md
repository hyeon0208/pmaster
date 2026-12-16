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
