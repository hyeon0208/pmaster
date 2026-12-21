# cut-with-children 진행 기록

T-048: 검사 증명과 자율 작업의 claude 실행이 제한 시간에 자식까지 끊기.

- 2026-12-22 task: T-048
- 2026-12-22 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-22 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-048과 T-042 기록으로 말할 수 있음 (by 자율 작업)
- 2026-12-22 decision: claude 세션은 SIGTERM 뒤 10초에 SIGKILL, 검사 증명은 verify처럼 2초 — 의견 셋 일치, 정지 뒤 resume이 이어 갈 대화 기록과 git index.lock 정리 틈 (by 자율 작업)
- 2026-12-22 decision: 사람의 정지도 제한 시간과 같이 묶음째 끊음 — 의견 셋 일치, 정지 뒤 남은 verify·서버가 다음 시작과 부딪힘 (by 자율 작업)
- 2026-12-22 decision: 검사 증명이 SIGINT·SIGTERM·SIGHUP을 받으면 돌던 실행을 묶음째 SIGKILL로 끊고 자기가 만든 그 worktree를 git worktree remove --force와 prune으로 지운 뒤 128+신호 번호로 끝냄 — 의견 셋 일치, verify와 같음 (by 자율 작업)
- 2026-12-22 decision: 검사 증명은 30분 제한만, 무활동 일찍 끊기 없음 — 의견 셋 일치, 범위 밖이고 오탐 위험 (by 자율 작업)
- 2026-12-22 decision: worktree-deps 제한 시간은 TASKS.md(T-055)에만 적음 — 의견 셋 일치, 멈춘 사례 없음 (by 자율 작업)
- 2026-12-22 review: plan 1 reviewer, 8 findings (6 fixed in the plan, 2 decided)
- 2026-12-22 decision: 정상으로 끝난 claude가 출력을 잡은 배경 프로세스를 남기면 끝나고 5초 뒤 묶음째 끊고 결과는 그대로 판정 — 의견 셋 일치, 3시간 낭비와 남은 서버의 포트 충돌을 같은 장치로 없앰 (by 자율 작업)
- 2026-12-22 decision: 검사 증명은 한 경우가 끊기면 남은 경우를 돌리지 않고 NOT PROVEN, proof에 "not run"으로 남김 — 의견 셋 일치, 결과가 이미 정해짐, 최악 90분이 30분으로 (by 자율 작업)
- 2026-12-22 decision: 밖에서 끊긴 검사 증명은 proof 파일을 쓰지 않음(있던 것은 그대로, 지금과 같음) — 끊긴 실행은 증명이 아니고 출력에 끊겼다고 나옴 (by 자율 작업)
- 2026-12-22 approved: intent and acceptance (5 items) by 자율 작업
- 2026-12-22 approved: acceptance (bug, 5 items) by 자율 작업
- 2026-12-22 red: 6140aa5 `test: cut-with-children acceptance criteria` — 다섯 항목 모두 고치기 전 코드에서 실패(멈추지 않고 실패: 가짜 프로세스는 20초 뒤 스스로 끝남). 3번 경우만 멈추고 SIGTERM에 3으로 끝나는 실행은 고치기 전에 PROVEN으로 나옴(거짓 증명 재현)
- 2026-12-22 발견: `scripts/prove-check`를 링크가 든 절대 경로(macOS `/var/...`)로 부르면 진입점 판정이 맞지 않아 아무것도 하지 않고 0으로 끝남(이번 작업 전부터). 테스트는 실제 경로로 부름, 고치기는 TASKS.md T-056
- 2026-12-22 fix: a779b2c `prove-check`는 실행을 자기 묶음으로 띄우고 제한 시간에 묶음째 끊음(끊긴 실행은 종료 코드와 관계없이 끝나지 않음, 남은 경우는 not run, 밖에서 끊기면 실행·worktree 정리), `runClaude`는 제한 시간·정지·남은 프로세스에 묶음째 끊음(SIGKILL까지 10초), 실행기 로그 `leader-cut` → VERIFIED (human interventions: 0, none)
- 2026-12-22 verify: a779b2c에서 `scripts/verify` → VERIFIED (4 checks, 173 acceptance items, red 5개 통과, tests 738 -> 746, 증거 .pmaster/evidence/cut-with-children/20261221-223402-748-a52d). 첫 실행은 내 Bash 배경 제한(600초)에 끊겨 다시 돌림
- 2026-12-22 확인 못 함: 실제 claude가 SIGTERM 뒤 10초 안에 대화 기록을 다 쓰고 resume이 이어지는지(가짜 claude로만 확인)
- 2026-12-22 확인 못 함: Linux(`/proc`, init 없는 컨테이너)에서 새 테스트(macOS에서만 돌림)
- 2026-12-22 self-correct: nothing due
- 2026-12-22 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기가 대신함
- 2026-12-22 fix: 끊은 뒤 claude(또는 증명의 셸)가 곧 끝나면 다른 묶음의 자손이 SIGTERM 직후 바로 SIGKILL을 받던 것 — 찍어 둔 프로세스가 모두 끝났을 때만 일찍 끝내고, 아니면 유예 시간을 기다림. 테스트 `cut grace`(고치기 전 코드에서 실패 확인)
- 2026-12-22 확인 못 함: Claude Code Bash 도구의 셸은 claude와 다른 묶음(실측 pgid 13689 대 92237)이라, 끝난 도구 호출이 배경에 남긴 서버(부모가 1)는 제한 시간·정지에 끊기지 않음. 한계로 docs/topics/autonomous-work.md에 적음
- 2026-12-22 verify: 9aa95b5에서 `scripts/verify --all` → VERIFIED (11 checks, 173 acceptance items, red 5개 통과, tests 738 -> 747, 증거 .pmaster/evidence/_run/20261221-225236-164-7c96), `scripts/audit-run . --base origin/main` → PASS
