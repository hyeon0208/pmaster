# verify-hung-check 진행 기록

T-042: 멈춘 검사를 끊고 어디서 멈췄는지 알리는 verify.

- 2026-12-20 task: T-042
- 2026-12-20 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-20 재현(Node 25.8.0, macOS): 3초 제한에서 SIGTERM을 무시하는 자식은 자식이 스스로 끝난 12.1초에 종료 코드 0으로 돌아옴(통과로 셈). 배경 손자가 파이프를 잡은 경우는 3.0초에 끝남(TASKS.md의 짐작과 다름)이지만 손자는 남음. `npm run`·`node --test`를 끊어도 손자 `sleep`이 남음. 검사 제한은 1200초에 재시도 1번
- 2026-12-20 측정: `npm run test:scripts` 138초, CPU 760초(11코어). 2코어 CI면 6분을 넘으므로 제한을 600초로 줄이지 않음
- 2026-12-20 확인 못 함: Node 25.8.0이 끝날 때 멈추는 것은 다시 일으키지 못함(`docs-guard.mjs` 빈 입력 600번, `docs-guard.test.mjs` 12번 모두 정상). 원인은 T-029에서 멈춘 프로세스를 직접 본 기록을 따름. 고칠지는 T-043
- 2026-12-20 review: plan 1 reviewers, 12 findings (11 fixed)
- 2026-12-20 decision: 시간 초과는 INCONCLUSIVE, 종료 코드 0이어도 통과가 아님, "환경이나 코드"라고 적음 — 의견 셋 일치 (by 자율 작업)
- 2026-12-20 decision: 시간 초과는 다시 돌리지 않음, 첫 실행이 실패했으면 그 실패를 남김 — 의견 셋 일치 (by 자율 작업)
- 2026-12-20 decision: 5분 동안 CPU도 출력도 전혀 없으면 일찍 끊음, 못 재면 제한 시간만 — 의견 셋 일치, 묶음 밖 daemon을 기다리는 검사를 끊지 않게 조금이라도 CPU를 쓰면 계속 (by 자율 작업)
- 2026-12-20 decision: red 확인의 시간 초과는 INCONCLUSIVE — 의견 셋 일치 (by 자율 작업)
- 2026-12-20 decision: Node 버전·NODE_OPTIONS는 T-043(사람)에 둠 — 의견 셋 일치 (by 자율 작업)
- 2026-12-20 decision: SIGTERM 뒤 2초에 SIGKILL — 의견 둘이 권함, 임시 파일을 정리할 틈 (by 자율 작업)
- 2026-12-20 approved: acceptance (bug, 6 items) by 자율 작업
- 2026-12-20 red: 4fd0e47 `test: verify-hung-check acceptance criteria` — 여섯 항목 모두 고치기 전 코드에서 실패
- 2026-12-20 fix: ac715c6 `run.mjs`의 `sh`가 검사를 자기 묶음으로 띄우고 제한·무활동이면 묶음째 끊음, 시간 초과는 재시도 없이 INCONCLUSIVE와 프로세스 이름, red·서명·신호 처리·`running.json` → NOT VERIFIED → VERIFIED (human interventions: 0, none)
- 2026-12-20 verify: ac715c6에서 `scripts/verify --all --base origin/main`(NODE_OPTIONS 없이) → VERIFIED (11 checks, 136 acceptance items, red 6개 통과, tests 671 -> 685, 증거 .pmaster/evidence/verify-hung-check/20261220-050922-819-4c08), `scripts/audit-run . --base origin/main` → PASS
- 2026-12-20 Linux: `node:24-bookworm` 컨테이너(Node 24.24.0)에서 새 테스트 여섯 항목 통과. 처음에는 `--init`이 없으면 cut·stopped가 실패함(거두지 않은 좀비를 산 것으로 셈). 테스트가 좀비를 죽은 것으로 세게 고친 뒤 `--init` 없이도 통과
- 2026-12-20 확인 못 함: 실제 Node 25.8.0 멈춤이 일어난 자리에서 끊기는 것(다시 일으키지 못해 흉내 낸 멈춤으로만 확인), 5분 넘게 조용한 Gradle 테스트
- 2026-12-20 self-correct: nothing due
- 2026-12-20 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기가 대신함
- 2026-12-20 실제 모양 확인: `npm run` → `node --test` → 테스트 파일 → 멈춘 자식을 기본값(제한 1200초, 무활동 300초) 그대로 돌려 305초에 끊기고 멈춘 자식 이름이 나옴
