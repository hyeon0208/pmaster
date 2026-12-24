## Review (plan) 2026-12-23 23:42 shared-git-state

Reviewers: 1 (size normal, range 1 from the autonomous run's start screen)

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
| 사람의 홈에 둔 것도 검토 글에 영향을 줌 (bugs-1) | 고침 | 판정용 저장소와 폴더의 자기 설정이 그것보다 먼저 쓰이게 하고 `judged-real`에 단계를 더함. 홈의 다른 git 설정은 T-093에 적음 |
| 검사가 판정용 저장소를 바꿀 수 있음 (bugs-1) | 고침 | 검사가 끝난 뒤 새로 만들고 `others-at-work`에 단계를 더함 |
| 커밋한 것으로 크기도 줄어듦 (bugs-1) | 고침 | `judged-real`에 인원을 더함 |
| 일부만 받은 저장소에서도 만들지 못함 (bugs-1) | 고침 | `check`가 실제로 한 번 만들어 봄 |
| 폴더에 origin/main, 태그, origin 주소가 없음 (bugs-1) | 고침 | 폴더에 넣고 `folder-needs`에 단계를 더함 |
| 최종 점검이 빠짐 (bugs-1) | 고침 | 무엇 1번과 `judged-real`에 더함 |
| fetch 실패를 보지 않음 (bugs-1) | 고침 | 무엇 4번과 `others-at-work`에 더함 |
| 보는 파일이 몇 개인지 기준에 없음 (bugs-1) | 고침 | "새로 보는 파일 둘"로 적음. 이름은 이유 글과 테스트에 있음 |
| 만든 시간과 크기, 디스크 부족 (bugs-1) | 고침 | 걸린 시간을 로그에 남기고, 실패하면 git이 말한 까닭을 그대로 적음. 크기는 재는 데 드는 시간이 아까워 뺌 |
| 공개 범위 (bugs-1, 사람이 정할 것) | 일반적인 말로만 적음 | `decide` 의견 셋 일치 |
| 검사 스크립트 둘을 따로 낼지 (bugs-1, 사람이 정할 것) | 같은 PR, 커밋은 따로 | `decide` 의견 셋 일치(검토자의 추천과 다름): 따로 먼저 내면 큰 지적이 열린 채 알려짐 |

## Review (plan) 2026-12-24 12:22 shared-git-state

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/auto/)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 공개 글에 `audit-run`이 놓치는 조건이 적힘 (bugs-1) | 고침 | 무엇을 지키는지만 남김 |
| 실행 폴더의 자리를 검토자의 guard가 스스로 셀 수 없음 (bugs-1, fresh-2) | 고침 | 실행기가 이미 넘기는 `PMX_AUTO_MAIN`의 저장소로 셈. 새 변수는 만들지 않고, 그 값이 없는 검토자 세션은 모두 막음 |
| 폴더 전체, 패치, 다른 폴더의 git에도 적용 (bugs-1, fresh-2) | 고침 | 셋 모두 `folder-needs` 테스트에 넣음 |
| 이 컴퓨터의 main을 읽는 곳이 더 있음 (bugs-1, fresh-2) | 일부 고침 | 막힌 리더의 커밋을 세는 곳은 고침. guard의 기준 판정과 리더가 돌리는 검사는 한계로 적음(실행기의 판정은 맞음). 머지 커밋을 모를 때의 대신 값은 GitHub가 머지된 PR에 늘 커밋을 주므로 그대로 둠 |
| 추적 ref도 실행기가 맞추기 (fresh-2) | 하지 않음 | 사람의 저장소에 사람이 정하지 않은 ref를 쓰게 됨. 보통 저장소에서는 fetch가 이미 맞춤 |
| `audit-run` 수정이 좁음 (bugs-1), 읽지 못한 이름은 실패로 (fresh-2) | 고침 | 해독기를 만들지 않고, 읽지 못하면 통과하지 않음 |
| 지적마다 테스트 이름과 먼저 실패한 기록 (bugs-1, fresh-2) | 고침 | intent의 표와 progress.md. 테스트를 먼저 커밋함 |
| `check`에 이름 없는 커밋 더하기 (bugs-1, fresh-2) | 뺌 | 같은 함수를 쓰므로 규칙을 정하면 충분함 |
| origin 없는 재개의 예외 (bugs-1, fresh-2) | 고침 | intent와 결정 기록에 적고, 그 실행은 시작한 main을 적지 않음 |
| origin을 못 읽을 때 기다리는 시간 (bugs-1, 사람이 정할 것) | 5분쯤 | 의견 하나도 몇 분을 권함. 30초면 짧은 끊김에 밤 작업이 멈추고, 10분을 작업마다 기다리면 끊긴 밤에 시간을 다 씀 |
| 쓰기를 막는 범위 (bugs-1, 사람이 정할 것) | 자기 폴더 밖 모든 파일 | 의견 셋과 검토자 둘이 일치 |
| `audit-run`을 이 PR에 둘지 (fresh-2, 사람이 정할 것) | 같은 PR, 커밋은 따로 | 의견 셋과 일치 |
| `secrets-seen`은 gitleaks가 없으면 건너뜀 (fresh-2) | 그대로 | CI에서는 반드시 돎 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| guard 대신 OS 수준에서 세션의 쓰기를 막음 | next task | TASKS.md T-121에 더함. Docker, 브라우저, 의존성 설치에 주는 영향을 확인하지 않음 |

