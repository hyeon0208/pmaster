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
