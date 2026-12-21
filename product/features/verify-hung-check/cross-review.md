## Review (plan) 2026-12-20 14:02 verify-hung-check

Reviewers: 1 (size small, range 1 from the autonomous run's start screen)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| ps 명령 글로 비밀 값이 샘 (bugs-1) | accepted | 실행 파일 이름과 스크립트 경로만 적음, named 기준에 더함 |
| 자식이 남지 않는다가 넓음 (bugs-1) | accepted | 새 session을 만든 고아와 verify SIGKILL은 범위 밖으로 명시. 자손을 계속 기록하는 안은 pid 재사용으로 남의 프로세스를 죽일 수 있어 안 함 |
| red 도중 신호면 worktree가 남음 (bugs-1) | accepted | 신호 때도 지움, stopped 기준에 더함 |
| 무활동 판정 미정 (bugs-1) | accepted, 값은 다름 | 1초 허용은 묶음 밖 daemon을 기다리는 Gradle을 끊을 수 있어 "전혀 안 씀"을 유지. Linux는 /proc로 0.01초. 못 재면 끔 |
| 배경 프로세스 모순 (bugs-1) | accepted | 출력을 잡으면 시간 초과, 아니면 그대로 |
| 서명 (bugs-1) | accepted | 고정 글 timed out |
| 기준 없는 약속 (bugs-1) | accepted | STOP·배경 프로세스는 기준에, 환경 변수·64MB는 intent에 |
| doctor 안내 문서 (bugs-1) | accepted | verify·pmx-run skill·how-it-works를 고침. judge는 inconclusive 줄 규칙이 그대로 맞음. `scripts/lib/install/update.mjs`의 안내(도구가 없거나 고장)는 업데이트 엔진이라 이번에 안 고침: 바로 위에 verify의 시간 초과 줄이 그대로 나옴 |
| 멈춤 버그의 red 안내 (bugs-1) | accepted | red 이유에 적음 |
| 코드 교착도 INCONCLUSIVE (bugs-1) | accepted | decide 의견 셋도 같음 |
| 시간 초과 2번이면 나머지 건너뜀 (bugs-1) | rejected | 건너뛴 검사의 결과를 잃고 새 규칙이 늘어남. 실제 기록은 실행마다 멈춤 하나. 남은 위험으로 적음 |
| 더 작은 대안 (bugs-1) | keep | 무활동 끊기가 없으면 멈춤마다 20분 |

