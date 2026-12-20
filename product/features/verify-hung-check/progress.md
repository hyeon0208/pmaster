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
