## Review (plan) 2026-12-22 16:22 protected-table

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
| 1 임시 복사본의 git 격리 (bugs-1) | 받음 | `.git`을 복사하지 않고 새 저장소, `GIT_*` 제거, 무시되는 파일 제외를 "무엇" 절과 기준에 적음. 원본의 status 비교는 넣지 않음: 다른 테스트·세션이 같은 폴더를 바꿀 수 있어 흔들림. 대신 복사본의 git 폴더가 복사본 안인지 단언 |
| 2 맞는 테스트가 없어도 통과하는 verify (bugs-1) | 받음 | 통과한 테스트 수를 세고 출력도 남기는 명령으로 바꿈 |
| 3 입구가 일찍 끝나도 통과 (bugs-1) | 받음 | 입구마다 꼭 불러오는 모듈을 기준에 넣음, 셸 기록의 범위를 `env bash`로 좁힘 |
| 4 연결한 프로젝트 규칙이 예외 (bugs-1) | 받음 | 기준에 예외로 적음 |
| 5 `guard: false` 행을 `re`로 직접 읽을 위험 (bugs-1) | 일부 받음 | 표 주석에 밝힘. 따로 목록을 두면 목록이 다시 둘이 됨(의견 셋은 같은 표에 찬성) |
| 6 owners가 그 행의 경로를 덮는지 (bugs-1) | 받음 | 행마다 자기 owners로 검사. 하위 프로젝트 틈은 범위 밖에 적음 |
| 7 머리말 고정과 T-059 충돌 (bugs-1) | 받음 | 기준은 경로 줄만 |
| ④를 별도 작업으로 미루기 (bugs-1, 사람 몫) | 받지 않음 | 사람이 고른 범위가 "②③④만". 하게 되면 합집합이라는 데는 의견 셋과 검토자가 같음 |
| fresh: 계산한 경로의 import를 금지하는 정적 검사 (bugs-1) | 그대로 둠(keep) | 테스트용 묶음 불러오기(`terminals/`)처럼 정당한 곳이 있고 하위 프로세스는 못 막음 |
## Review (code) 2026-12-23 00:57 protected-table

Reviewers: 3 (size normal, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, security | chief architect | Claude sub-agent |  |
| goal-3 | goal, tests | senior product manager (PM) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 흔적을 확인하지 않는 입구가 남음 (bugs-1, fresh-2, goal-3, major) | 받음 | `ENTRIES` 표 하나로 합쳐 종료 코드와 흔적을 필수로 함. 입구 6개를 일찍 끝내 보니 모두 실패로 잡힘 |
| `protected-paths.mjs` 끝 줄바꿈 (bugs-1, fresh-2) | 받음 | 되돌림 |
| 문서의 `LOADS`·`DID` 이름 (bugs-1) | 받음 | `ENTRIES`로 고침 |
| 수정 중인 테스트가 실패 (bugs-1) | 받음 | 고치던 중간 상태. 색인 표시를 남긴 낡은 색인으로 바꿔 통과 |
| CODEOWNERS 머리말의 `PROTECTED` (fresh-2) | 받지 않음 | 범위 밖으로 정함. `.github/`는 사람이 고치는 T-059에 남김 |
| T-058 번호가 닫힌 #79의 브랜치와 같음 (goal-3) | 받지 않음 | #79는 병합하지 않고 T-044는 다시 설계하므로 `main`에서 겹치지 않음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| glob별 `needs` 맵을 따로 두기 (fresh-2) | keep | 행마다 적는 지금 모양이 표 하나로 읽히고, 어긋나면 테스트가 실패함 |
