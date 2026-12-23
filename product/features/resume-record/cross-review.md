## Review (plan) 2026-12-23 11:50 resume-record

Reviewers: 3 (size normal, range 2-3 from the autonomous run's start screen)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, security | chief architect | Claude sub-agent |  |
| goal-3 | goal, tests | senior product manager (PM) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| PR 번호가 push 뒤에 정해져 사본에 없음 (셋 모두) | 받음 | 저장할 때마다 상태 전체를 봉인. CI를 기다리다 강제로 끝난 뒤 재개하는 단계를 기준에 넣음 |
| `fixesMain`·`mergeStarted`·`run.merged`가 빠짐 (셋 모두) | 받음 | 값을 고르지 않고 상태 전체를 봉인하므로 빠질 것이 없음. fixesMain 단계를 넣음 |
| 사본에 없는 검토 파일 (fresh-2) | 받음 | 검토를 저장한 직후 봉인하고, 재개 때 봉인의 검토로 되돌림. 봉인에 없는 파일의 지적은 전처럼 열린 것으로 셈 |
| 빈 `frozenHash`면 다시 고정 (goal-3) | 받음 | 재개는 다시 고정하지 않음. 단계를 넣음 |
| 첫 사본 실패가 로그뿐, push 제한 시간 (bugs-1) | 받음 | 시작할 때 못 올리면 시작하지 않음. 1분 제한 |
| 사본에 형식 버전 (bugs-1) | 안 함 | origin에는 해시만 있음. 형식이 달라지면 맞는 파일이 없어 재개하지 않음 |
| 앞 실행의 사본을 지우는 범위 (bugs-1, goal-3) | 받음 | 이 컴퓨터의 `runs/`에 있는 번호만. 다른 컴퓨터의 ref가 남는 단계를 넣음 |
| `hashDir`가 `node_modules`를 건너뜀 (bugs-1) | 받음 | 건너뛰지 않음. 고정할 때 복사하지 않으므로 있으면 다른 것 |
| 실행 번호가 `run.json`에서 옴 (fresh-2) | 받음 | 정해진 꼴만 받음. 앞 실행의 ref를 지워 옛 실행을 되살리지 못하게 함 |
| 공개 저장소 노출, 소금 (fresh-2) | 받음 | origin에는 무작위 값을 섞은 해시만 |
| 바뀐 것을 사람이 모름 (bugs-1, goal-3) | 받음 | decide 4: 보고서의 문제 칸 |
| 리더에게 git 로그인이 남음 (fresh-2) | 다음 작업 | decide 6: TASKS.md T-093. intent의 문장은 "바꾸기 더 어렵다"로 고침 |
| T-053의 승인된 기준 두 곳과 부딪힘 (bugs-1, goal-3) | 좁힘 | decide 5: 자율 작업은 바꿀 수 없음. 새 기준을 origin을 읽을 수 있을 때로 좁히고 TASKS.md T-094 [decision] |
| `approval.json`이 범위에 없음 (goal-3) | 받음 | 범위 밖에 까닭과 함께 적음 |
| 이름에 맞는 테스트가 없어도 `node --test`가 0 (goal-3) | 받음 | 단계마다 테스트를 나누고 기준 커밋에서 하나씩 실패를 확인함 |
| 결정표가 "정하는 중" (셋 모두) | 받음 | decide 뒤 채움 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 나. 전체 스냅샷은 이 컴퓨터에, origin에는 해시만 | change now | 의견 셋 일치. 빠뜨릴 값과 공개할 값이 없고 항목별로 되돌리는 코드도 필요 없음 |
| 다. 재개를 없애고 새로 시작 | keep | 재개는 사람이 쓰는 기능이고 T-053이 이미 그 위에 있음. 하던 작업과 검토를 다시 하게 됨 |

