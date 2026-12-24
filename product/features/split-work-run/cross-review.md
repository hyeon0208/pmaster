## Review (plan) 2026-12-24 15:01 split-work-run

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
| 밀린 작업이 계속 밀림 (fresh-2 1, bugs-1 7) | 고침 | 먼저 머지된 작업 때문에 다시 맞추는 동안 머지 차례를 그대로 가짐. `one-merge`에 단계. 기다린 시간을 로그에 |
| `add-task` 번호가 겹칠 수 있음 (fresh-2 2, bugs-1 6) | 고침 | 번호가 겹치지 않게 하고, 여럿이 도는데 작업 폴더 밖에서 부르면 거절. `right-task`에 두 단계 |
| 순서만 필요한 작업 (fresh-2 3, bugs-1 3) | 고침 | 작업 파일에 `after`. 앞 작업이 끝나면(보류여도) 시작. `TASKS.md`의 `depends`도 같은 뜻. 안내 글 두 곳을 고침 |
| 되돌릴 값을 모름 (fresh-2 4, bugs-1 10) | 고침 | 처음 값을 실행 폴더의 본인만 읽는 파일에 두고, 재개를 거절하는 글(이 컴퓨터에만 보임)이 자리를 알림 |
| 실행기가 멈추는 다른 곳 (fresh-2 5) | 고침 | push와 머지 뒤 main 받기를 `checks-beside`에 넣음. 봉인이 1분까지 막는 것은 T-126에 남음 |
| 빠진 완료 기준 (fresh-2 6, bugs-1 8) | 고침 | 정지와 재개는 `side-by-side`, 잇단 보류를 끝난 순서로 세기는 `failed-alone` |
| `TASKS.md`의 T-106 `files` (fresh-2 7) | 고침 | 빠진 세 곳을 적음 |
| 완료 기준끼리 충돌: main 고치기 (bugs-1 1) | 고침 | `overlap-waits`에 예외를 적음 |
| 함께 쓰는 `.git`의 main (bugs-1 2) | 고침 | 설계에는 있었고 기준에 없었음. `own-origin`에 단계 |
| 설정 이름도 비밀일 수 있음 (bugs-1 4) | 고침 | 멈춘 이유에는 이름의 가운데 부분을 적지 않음. `shared-git-who`에 단계 |
| 재개 때 홈 설정 (bugs-1 5) | 이 작업에서 하지 않음 | 홈 설정은 다른 프로그램도 바꾸고 사람의 모든 git이 씀. T-093이 정하기로 되어 있음. 기준값을 리더 시작 전에 봉인하는 것은 넣음 |
| 폴더별 설정은 누가 바꿨는지 분명함 (bugs-1 9) | 고침 | 그 작업을 보류. `shared-git-who`에 단계 |
| 실행기 저장소의 설정 사본 (bugs-1 11) | 고침 | 본인만 읽고, 끝나거나 멈추면 지움. `own-origin`에 단계 |
| "로그인이 없음"이 넓음 (bugs-1 12) | 고침 | 환경 변수와 gh 설정의 로그인으로 좁힘. 나머지는 T-093 |
| LFS (bugs-1 13) | 고침 | `scripts/pmx-auto check`가 시작 전에 알림 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 겹침을 세는 법: 파일로 적기 / 테스트·문서는 세지 않기 | change now | 의견 셋이 파일로 적기에 일치. 규칙은 그대로 두고 pmx-plan 9a와 pmx-auto 스킬에 적음. 열린 작업의 `files`를 고치는 것은 다음 작업 |
| `own-origin`을 먼저 머지 | keep | 의견 셋이 PR 하나에 일치. 자율 작업의 리더는 작업을 나누지 않음(pmx-plan 9a). 대신 `own-origin`을 첫 구현 커밋으로 함 |
| 리더 하나만 두고 CI를 기다리는 동안 다음 것 시작 | keep | 의견 셋 일치. 사람이 2026-12-23에 정한 것. `auto.parallel` 1이 하나씩 도는 길로 남음 |


## Review (code) 2026-12-24 21:28 split-work-run

Reviewers: 1 (size tiny, range default from --reviewers)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

Not used (more models than seats): Codex subscription

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| T-117에 `auto/review.mjs`가 빠짐 (bugs-1 1) | 고침 | 작업 글이 그 파일을 말함. 설명 문서도 더함 |
| T-126이 `main.mjs`·`record.mjs`만 적음 (bugs-1 2) | 고침 | `ci.mjs`와 `report.mjs`도 `gh`를 부름을 확인함. `scripts/lib/auto/`로 둠 |
| T-089는 방법이 정해지지 않음 (bugs-1 3) | 고침 | `scripts/lib/verify/`로 되돌림. 같은 눈으로 나머지를 다시 봐 T-091에 `prove-check.mjs`를 더함 |
| 잰 결과가 progress.md에 없음 (bugs-1 4) | 고침 | 고친 뒤 다시 재어 적음 |
| T-123의 글이 셋이라고 함 (bugs-1 5) | 하지 않음 | 맞는 지적(`push failed`는 이미 `publicWords`를 거침)이지만 전부터 있던 글이고 이 작업은 `files`만 바꿈. 사람에게 알림 |
| T-128에 `skill`이 없음 (bugs-1 6) | 고침 | `pmx-run`을 적음 |
| 다른 방법: 시작할 때 리더가 `files`를 다시 확인 (bugs-1) | keep | 틀린 줄은 리베이스와 다시 받는 CI·검토가 잡음. 규칙을 더할지는 사람에게 물음 |

