## Review (plan) 2026-12-23 02:04 prove-deps-limit

Reviewers: 1 (size tiny, range 1 from the autonomous run's start screen)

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
| "신호로 죽은 설치(메모리 부족 등)"는 npm만 죽는 흔한 경우를 못 잡음 (1) | accepted | worktree-deps 자체로 좁히고, npm만 죽는 경우는 범위 밖과 T-085에 적음 |
| "실행의 판정과 같음"은 남은 경우를 멈추는 점에서 틀림 (1) | accepted | 일부러 다르게 한다고 근거를 고침 |
| 신호로 죽은 설치가 남긴 프로세스 (1) | accepted | 신호로 죽으면 묶음째 SIGKILL, prove-deps-killed 기준에 넣음 |
| proof에 설치 출력의 끝부분 (1) | accepted | 무엇 2와 prove-deps-cut 기준 |
| 범위 밖 목록에 install/update.mjs가 빠짐 (1) | accepted | 코드로 확인, intent와 T-077에 더함 |
| "왜"의 네트워크 멈춤은 과장 (1) | accepted | 설치 스크립트 멈춤을 함께 적음 |
| 3번 경우만 설치가 실패할 때의 거짓 PROVEN (1) | next task | decide의 의견 셋도 미루기를 권함, T-085. 선택지에 좁은 규칙을 더함 |
| 전체 상한 추가 (1) | rejected | 멈춤은 30분에 끝남. 세 경우가 모두 느린 정상 설치를 끊을 이유가 없음 |

### Fresh start decision

| Alternative | Choice | Reason |
|---|---|---|
| 제한을 worktree-deps 안에 두기 | next task | 시작 화면의 작업은 prove-check. 다른 호출처를 정할 T-077에서 함께 봄 |

