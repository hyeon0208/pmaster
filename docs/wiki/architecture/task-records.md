---
description: 작업 목록과 진행 기록이 저장소 밖 어디에 있나, 누가 무엇으로 바꾸나, 작업의 네 상태, 목록이 없거나 깨졌을 때
paths:
  - scripts/pmx-task
  - scripts/lib/records.mjs
  - scripts/lib/records-move.mjs
  - scripts/lib/task-flow.mjs
  - scripts/lib/task-command.mjs
  - scripts/lib/task-lines.mjs
  - scripts/lib/tasks-here.mjs
  - scripts/lib/merged.mjs
---
# 작업 목록과 진행 기록 (기록 폴더)

제품에 대한 약속(정책, 기획서, 완료 기준)은 git에 두고, 일하는 과정(작업 목록, 진행 기록)은 내 컴퓨터의 **기록 폴더**에 둔다. 같은 저장소의 worktree는 모두 목록 하나를 함께 본다. 그래서 PR끼리 `TASKS.md`에서 충돌하지 않는다.

## 기록 폴더

`~/.pmaster/projects/<이름>/`. 이름은 저장소의 공통 `.git` 위치로 정한다(`repoKey`, 자율 작업과 같음).

| 파일 | 무엇 |
|---|---|
| `project.json` | 어느 프로젝트의 기록인지(폴더, 공통 `.git`, origin)와 형식의 버전 |
| `TASKS.md` | 작업 목록 |
| `features/<기능>/progress.md` | 진행 기록. 기능이 없는 작업은 `features/<작업 번호>/` |
| `sub/<경로>/` | 하위 프로젝트(자기 `product/features/`가 있는 폴더)의 목록과 기록 |
| `.git` | 쓸 때마다 남는 로컬 커밋. 실수를 되돌리는 데만 쓰고 원격에 올리지 않는다 |

어느 목록을 쓰는지는 `records.mjs`의 `placeOf` 하나가 정한다: 기록 폴더에 목록이 있으면 그것, 없으면 저장소의 `TASKS.md`(T-236에서 없앨 옛 방식), 둘 다 없으면 까닭을 말한다. 설정은 없다.

## 작업의 상태

```mermaid
stateDiagram-v2
  state "할 일 (Planned)" as P
  state "진행 중 (In Progress)" as I
  state "머지 대기 (Waiting for Merge)" as W
  state "완료 (Completed)" as C
  P --> I: start
  I --> W: ready
  W --> I: back
  I --> P: back, 자율 작업의 보류
  W --> C: 합쳐진 것을 확인, 또는 사람의 done
  C --> P: 되돌린 머지
```

- 진행 중인 작업의 주인은 브랜치다. Stop hook, verify, land는 지금 브랜치의 작업만 본다(`tasks-here.mjs`). 브랜치 이름이 바뀌었으면 git이 적어 둔 이름 바꾼 기록(reflog)으로 잇는다. 지워진 브랜치는 이름이 바뀐 것으로 보지 않는다.
- `ready`는 지금 내용이 검사를 통과한 기록(CI가 판정하는 곳에서는 `re-review: CLEAR`)이 있어야 된다.
- 완료는 확인된 사실로만 된다(`merged.mjs`): 적어 둔 커밋까지 담은 PR이 기준 브랜치에 합쳐졌거나, 그 커밋이 기준 브랜치에 있다. 확인은 `/pmx-status`, 세션 시작, 기대는 작업을 시작할 때, 자율 작업에서 한다. 확인할 길이 없으면(PR 없이 뭉쳐 합침) 사람이 `done`으로 적는다.
- 기대는 작업(`depends`)은 앞 작업이 완료여야 시작한다.

## 바꾸는 법

`scripts/pmx-task`로만 바꾼다. 인자 없이 치면 명령을 모두 보여 준다. 한 번에 하나씩 쓰므로 여러 창이 함께 써도 줄이 사라지거나 번호가 겹치지 않는다.

| 누가 | 명령 |
|---|---|
| AI와 사람 | `add`, `start`, `ready`, `back`, `set`, `note`, `show` |
| 사람만, 대화 창에서 `!`로 | `decided`(사람이 정할 작업을 정함), `done`(확인할 길이 없는 작업의 완료). AI가 부르면 guard가 막는다 |
| 사람만, Claude Code 밖 터미널에서 | `move --yes`(저장소의 기록을 옮김), `connect`(옮긴 폴더를 잇거나 새 목록을 만듦). 명령이 스스로 거절한다 |

- 진행 기록은 한 줄씩 더하기만 된다. 틀린 줄은 새 줄로 바로잡는다.
- AI가 파일을 직접 고치거나 기록 폴더 위치를 바꾸는 환경 변수를 붙이면 guard가 막는다. 사람은 편집기로 고쳐도 된다.
- `scripts/land`와 자율 작업은 작업 제목, 승인 줄, 결정을 PR 설명에 넣는다(PR이 없으면 커밋 메시지). 비밀 값이 보이면 멈춘다.

## 목록이 없거나 깨졌을 때

빈 목록을 저절로 만들지 않는다. 없는 것을 "작업 없음"으로 보면 검사가 조용히 꺼지기 때문이다.

| 어디 | `verify` | Stop hook | `land`, 자율 작업, `pmx-task` |
|---|---|---|---|
| CI | 목록은 보지 않았다고 적고 판정 | 돌지 않음 | — |
| 새로 받은 컴퓨터 | 위와 같음 | 막지 않음 | 멈추고 만드는 명령을 말함 |
| 옮기거나 이름을 바꾼 폴더 | 실패, 잇는 명령을 말함 | 막음 | 멈춤 |
| 목록이 깨졌거나 형식이 더 새것 | 실패 | 막음 | 멈춤 |

## 자율 작업

- 실행기가 목록을 바꾼다(`runnerTask`): 작업을 시작하면 진행 중, 보류하거나 멈추면 까닭과 함께 할 일, 머지하면 완료. 목록에 없는 작업(도는 중에 더한 것)은 시작할 때 줄을 하나 만들고, 그 번호로 기록을 읽는다.
- 검토자와 고정 검사는 저장소의 사본에서 돌므로 `PMX_AUTO_MAIN`으로 원래 프로젝트의 기록을 찾는다. 읽기만 한다.
- `risky:` 줄, 보고서의 결정과 확인하지 못한 것은 진행 기록의 그 작업 부분에서 읽는다.

## 한계

- GitHub나 다른 컴퓨터에서는 목록을 볼 수 없고, 컴퓨터가 고장 나면 잃는다(hyeonjun이 받아들임, 2026-12-28).
- 승인 줄은 기록이지 증명이 아니다. AI가 명령으로 거짓 승인을 적는 것은 막지 못하고, 사람이 PR 설명에서 본다.
- 디자인 시안이 어느 작업의 것인지는 목록이 있어야 알므로 CI가 아니라 `scripts/land`가 본다. land를 거치지 않은 PR에서는 빠진다.

결정 기록: [0058](../../adr/0058-task-records-on-this-computer.md), [0059](../../adr/0059-records-change-only-through-a-command.md). 원본: `product/features/local-tasks/intent.md`
