# prove-deps-limit 진행 기록

T-055: 검사 증명의 의존성 설치에 제한 시간 두기.

- 2026-12-23 task: T-055
- 2026-12-23 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-055와 T-048 기록으로 말할 수 있음 (by 자율 작업)
- 2026-12-23 decision: 의존성 설치는 경우마다 따로 30분(실행과 같은 값) — 의견 셋 일치, lockfile 네 곳의 npm ci가 차례로 돌 수 있고 합치면 되던 증명이 끊길 수 있음 (by 자율 작업)
- 2026-12-23 decision: worktree-deps 자체가 신호로 죽은 설치도 끊긴 설치처럼 증명이 아니고 남은 경우를 돌리지 않음 — 의견 둘, 결과가 이미 정해짐 (by 자율 작업)
- 2026-12-23 decision: 0이 아닌 코드로 끝난 설치는 지금처럼 보지 않고 TASKS.md T-085에 거짓 PROVEN 재현과 해결 후보를 적음 — 의견 셋 일치, 범위 밖이고 전부터 있던 구멍 (by 자율 작업)
- 2026-12-23 decision: 제한은 worktree-deps 안이 아니라 prove-check에 둠 — 시작 화면의 말, 끊는 함수가 이미 있음. 다른 호출처는 TASKS.md T-077 (by 자율 작업)
- 2026-12-23 review: plan 1 reviewer, 9 findings (6 fixed in the plan, 3 decided)
- 2026-12-23 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-23 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-23 red: 37e3135 `test: prove-deps-limit acceptance criteria` — 세 항목 모두 고치기 전 코드에서 실패. 구현 커밋에서 `prove-deps-killed`의 가짜 npm을 고침(하위 셸을 먼저 죽여 worktree-deps가 1로 끝나던 경합, 위쪽부터 한 번에 죽임). 고친 테스트도 고치기 전 코드에서 실패함을 확인
- 2026-12-23 fix: 설치를 실행과 같은 `runCommand`로 띄워 30분에 묶음째 끊음, 끊기거나 신호로 죽은 설치는 증명이 아님, 신호로 죽은 명령이 남긴 자손도 끊음. 관련 테스트 42개, check:docs, check:config 통과. 전체 verify는 로컬에서 돌리지 않음(CI) (human interventions: 0, none)
- 2026-12-23 확인 못 함: 실제 `npm ci`가 멈춘 경우(가짜 npm으로만 확인)
- 2026-12-23 확인 못 함: Linux에서 새 테스트(macOS에서만 돌림)
- 2026-12-23 self-correct: nothing due
- 2026-12-23 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기가 대신함
