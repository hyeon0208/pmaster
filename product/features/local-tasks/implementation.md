# local-tasks 구현 계획

- 상태: 승인(hyeonjun, 2026-12-28). 기획: [intent.md](intent.md). 줄 번호 대신 함수 이름을 적는다(main c8288a17 기준).

## 구조

```mermaid
flowchart LR
  A[AI: scripts/pmx-task] --> M
  H[hook: Stop, 매 입력, 세션 시작] --> M
  V[verify, land, review, pmx-session] --> M
  R[자율 작업 실행기] --> M
  M["scripts/lib/records.mjs<br/>어디에 있나, 읽기, 한 번에 하나씩 쓰기"] -->|목록이 있으면 먼저| L["~/.pmaster/projects/이름/<br/>TASKS.md, features/…/progress.md, 로컬 git"]
  M -->|없으면, T-236까지만| P["저장소의 TASKS.md, product/features/…/progress.md"]
  G[guard] -.->|직접 쓰기 막음| L
```

## 기록 폴더

```
~/.pmaster/projects/<repoKey>/
  project.json                     version(1), 저장소 폴더, 공통 .git, origin 주소(폴더를 옮겼을 때 찾는 데만 씀)
  TASKS.md                         지금과 같은 형식. "## Waiting for Merge" 절이 더해짐
  features/<기능>/progress.md
  sub/<하위 폴더>/…                하위 프로젝트의 같은 모양
  .git/                            쓸 때마다 커밋. 원격 없음, 사람의 git 설정과 hook을 쓰지 않음
```

- 권한: `projects/`는 700, 파일은 600.
- 쓰는 차례: 잠금 → 다시 읽기 → 검사 → 파일을 통째로 바꿔 넣기 → 로컬 커밋(5초에서 끊음, 자동 정리 끔) → 잠금 풀기. 커밋이 실패하면 파일은 두고 알리며, 다음 쓰기가 함께 커밋한다.
- `state-file.mjs`의 `withLock`은 자기가 만든 잠금인지 표를 보고 푼다(지금은 남이 다시 잡은 잠금도 지움).

작업 줄에 더해지는 칸(명령만 적음):

| 상태 | 칸 |
|---|---|
| In Progress | `-> branch: <이름> -> folder: <경로, 홈은 ~> -> from: <시작한 커밋>` |
| Waiting for Merge | 위의 것과 `-> head: <커밋>`(커밋 전이면 `none`), `-> pr: <번호>`(PR이 있을 때) |
| Completed | `-> merged: <커밋>`(알 때) |

## 명령: `scripts/pmx-task`

| 명령 | 하는 일 | 저장소 방식에서 |
|---|---|---|
| `add "<제목> -> verify: …"` | 번호를 정해 Planned에 더하고 번호를 출력 | `TASKS.md`에 더함 |
| `start <작업>` | `depends`가 모두 완료인지 확인하고 In Progress로. 이 작업의 진행 기록을 출력 | 지금처럼 줄을 옮김 |
| `ready <작업>` | 지금 내용이 통과한 기록을 확인하고 Waiting for Merge로. CI가 판정하면 `land --ci`와 같은 조건(`notReReviewed`) | Completed로(조건은 지금처럼 `land`가 봄) |
| `back <작업> --why <까닭>` | 머지 대기를 In Progress로, 진행 중과 완료를 Planned로 | 줄을 옮김 |
| `set <작업> <칸> <값>` | `files`, `depends`, `verify`, `commit`, `feature`, 제목. 고친 뒤 `personDecides`에서 풀리면 거절 | 같음 |
| `note [--feature <기능>] "<글>"` | 진행 기록에 날짜를 붙여 한 줄 더함. 다른 브랜치에서 진행 중인 작업의 기능이면 거절 | `progress.md`에 더함 |
| `show [<작업>]` | 작업 줄과 이 작업의 진행 기록 | 같음 |
| `decided <작업> "<정한 것>"` | 사람만(guard). `[decision]`을 떼고 정한 것을 적음 | 같음 |
| `done <작업> "<까닭>"` | 사람만(guard). 확인할 길이 없는 머지 대기를 완료로 | — |
| `move [--yes]` | 미리 보기는 누구나. `--yes`는 `CLAUDECODE`가 있으면 거절 | — |
| `connect <기록 폴더>`, `connect --new` | `CLAUDECODE`가 있으면 거절. 옮긴 프로젝트 폴더 잇기, 새 빈 목록 만들기 | — |

글을 받는 명령은 줄바꿈과 `<!-- pmaster:`를 거절하고, 적기 전에 `secretProblem`으로 비밀 값을 본다.

## 합쳐졌는지 보는 법

```mermaid
flowchart TD
  A[머지 대기인 작업] --> B{브랜치가 아직 있나}
  B -->|예| C[그 끝 커밋을 head로 다시 적음]
  B -->|아니요| D[적어 둔 head를 씀]
  C --> E{시작한 뒤 커밋이 있나}
  D --> E
  E -->|없음| W[머지 대기 그대로]
  E -->|있음| F{기준 브랜치에 head가 들어 있나}
  F -->|예| Z[완료]
  F -->|아니요| G{PR이 이 저장소의 기준 브랜치에 합쳐졌고<br/>head까지 담았나}
  G -->|예| Z
  G -->|아니요, 답 없음| W
```

## 바꿀 곳

| 곳 | 지금 | 바뀐 뒤(기록 폴더를 쓸 때) |
|---|---|---|
| `verify/tasks.mjs` readTasks | 파일이 없으면 null | `records.mjs`로. 없음, 읽지 못함, 이 컴퓨터에 폴더 없음을 구분해 줌 |
| `verify/main.mjs` | 모든 줄의 검증 칸, merge-base와 견준 번호 | 지금 브랜치의 줄만. 목록이 없을 때는 기획 5절의 표대로. CI인지는 있는 `ciVariable`(`verify/git.mjs`)로 봄 |
| `stop-hook.mjs` | 루트와 하위 `TASKS.md`의 In Progress | 지금 브랜치의 작업. 하위 프로젝트는 `product/features`로 찾음. 목록이 없으면 까닭 |
| `status.mjs` completedOn, activeTask, elsewhere, notReReviewed | base의 `TASKS.md`에서 완료인지 | 목록의 상태와 브랜치. `active-record.mjs`는 쓰지 않음 |
| `status.mjs` contentKey, `last-verified.mjs` | `progress.md`를 빼고 계산 | 저장소에 없으므로 그대로 둠 |
| `land.mjs` commitMessage, mergedWith, landCi | HEAD와 견주어 끝낸 작업을 찾음 | 지금 브랜치의 작업. 번호 겹침은 볼 것이 없음. PR을 열면 번호와 커밋을 적음 |
| `pr-body.mjs` | 글과 검사 결과 | 작업과 승인 부분을 표시(`<!-- pmaster:task -->`)로 감싸 넣고, 그 부분만 바꿈 |
| `task-state.mjs`, `plan-gate.mjs`, `stage-line.mjs`, `design-canvas.mjs`, `review/main.mjs` | `progress.md` 경로를 직접 만듦 | `records.mjs`의 함수로 |
| `design-canvas.mjs` canvasProblems | 시안의 작업이 목록에 있고 끝나지 않았는지 | 이 부분만 `land`에서. `check:docs`는 나머지 |
| `docs-guard.mjs`, `docs-index.mjs` | `progress.md`를 읽어야 함, 목차가 `TASKS.md`를 말함 | 읽기 요구에서 뺌. 목차에서 `TASKS.md`를 가리키는 글을 `/pmx-status`로 바꿈(CI와 같게) |
| `review/change.mjs` changeOf | 커밋 사이의 `progress.md` 변경에서 `risky:` | 진행 기록의 이 작업 부분에서 |
| `session.mjs` | 인계 글에 줄을 옮기라고 적음 | `pmx-task start`. 충돌 푸는 안내는 뺌 |
| `auto/main.mjs` tasksOnMain, taskFacts, splitForPerson, sinceThen, leaderPrompt | main과 브랜치의 `TASKS.md`, 커밋의 `progress.md` | 목록과 진행 기록. 머지, 보류, 정지, 재개 때 상태를 적음 |
| `auto/order.mjs`, `person-decides.mjs`, `words.mjs`, `text.mjs` | 폴더와 main의 `TASKS.md` | 목록 하나. "main에 올리라"는 안내를 바꿈 |
| `guard.mjs` | `~/.pmaster/auto`를 막음 | 기록 폴더도. `checkAnswer`가 보는 명령에 `pmx-task`, `land`, `verify`, `pmx-status`를, 변수에 `PMX_RECORDS_HOME`, `PMX_AUTO_MAIN`을 더함. `decided`, `done` 막기 |
| `protected-paths.mjs` | 최상위 스크립트 목록 | `pmx-task`와 `records.mjs` |
| `install/` | `TASKS.md`를 만듦 | 기록 폴더의 시작 목록. 업데이트는 바꾸지 않음 |
| `.github/workflows/ci.yml` | `*/TASKS.md`로 하위 프로젝트를 찾음 | `*/product/features/*/acceptance.json`도 함께 찾아 폴더마다 한 번. 보호 파일이라 사람이 허락 창에서 승인 |
| 스킬, `AGENTS.md`, `judge.md` | 두 파일을 직접 고치라고 함 | `scripts/pmx-task`를 쓰라고 함(두 방식에 같은 글) |
| README 3개, `docs/how-it-works*`, `configuration.md`, `documents*`, 위키 | | 함께 고침 |

## 일하는 순서

각 단계 끝에 있던 테스트가 그대로 통과해야 다음으로 간다. PR은 하나, 커밋은 단계마다 나눈다.

1. 완료 기준과 실패하는 테스트. 단계마다 테스트를 따로 두고(`one-list 1: …`) 하나씩 모두 실패하는 것을 본다.
2. `records.mjs`: 위치, 읽기, 쓰기. 저장소 방식만 연결하고 동작은 그대로(기존 테스트가 지킴).
3. 기록 폴더와 `pmx-task`, guard. → `write-together`, `records-guard`
4. 상태: Stop hook, status, verify, land. → `one-list`, `own-task-only`, `merge-states`, `list-missing`
5. PR의 작업과 승인 부분. → `approvals-in-pr`
6. 자율 작업. → `auto-local`
7. 옮기기, 새 프로젝트. → `move-records`, `new-project`
8. CI, 스킬과 문서, 위키 페이지, ADR(기록 폴더, 승인 기록 보호. 0006, 0008, 0044에서 바뀌는 부분을 가리킴).

## 조심할 것

- 테스트는 `PMX_RECORDS_HOME`을 임시 폴더로 준다. 주지 않으면 스크립트가 시험 저장소마다 진짜 `~/.pmaster/projects`에 폴더를 만든다. 테스트가 시작할 때 이 값이 없으면 실패하게 한다.
- `PMX_AUTO_MAIN`은 자율 작업 폴더 안에서 부른 때만 쓴다. 고정 검사 안의 테스트가 만든 저장소까지 이 값을 따르면 사람의 목록을 읽는다.
- 옛 실행기와 새 코드가 섞이는 때: 도는 실행이 있으면 옮기기를 막는다.
- 옛 방식은 T-236에서 지운다. 읽기와 쓰기를 `records.mjs` 한 곳에 모아 그때 그 갈래만 지우면 되게 한다.
- hook에서는 GitHub에 묻는 시간을 3초로 자른다(새 버전 알림과 같음).
