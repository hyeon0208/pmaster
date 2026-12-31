---
description: 큰 작업을 조각으로 나누고, 겹치지 않는 것을 찾아 새 창에서 함께 만들고, PR을 합칠 순서대로 보는 법(scripts/pmx-session)
paths:
  - scripts/lib/session.mjs
  - scripts/pmx-session
  - scripts/lib/terminals/**
---
# 큰 작업 나누기와 함께 하기 (`scripts/pmx-session`)

큰 작업은 코드를 쓰기 전에 조각으로 나눈다. 조각, 바꾸는 파일, 함께 할 것과 기다릴 것, 합치는 순서를 사람에게 보여 주고 함께 할지 묻는다. 사람이 분명히 그러자고 할 때만 함께 하고, 아니면 하나씩 한다. 자기 전에 맡기는 함께 만들기는 [자율 작업의 함께 만들기](autonomous-parallel.md)에 있다.

```mermaid
flowchart LR
  A[큰 작업] --> B["조각과 순서: pmx-plan 9a, pmx-session plan"]
  B -->|함께 하자고 하지 않음| C[하나씩]
  B -->|함께| D{git.autoMerge}
  D -->|꺼짐| E["pmx-session open: 조각마다 폴더와 창"]
  D -->|켜짐| F["사람이 /pmx-auto로 맡김"]
  E --> G["pmx-session results, prs: 합칠 순서"]
  F --> H[머지 관문을 지나 하나씩]
```

## 나누기 (`pmx-plan` 9a)

- 나누는 때: 큰 변경(백엔드와 프론트엔드가 함께 바뀜, 표나 API가 생기거나 바뀜, 나눌 수 있음)이면서 겹치지 않는 조각이 둘 이상일 때. 자율 작업의 리더는 맡은 작업을 나누지 않는다.
- 조각은 작업 하나이자 PR 하나다. 그것만 머지돼도 `git.mergeInto`가 깨지지 않아야 한다. 그렇게 자를 수 없으면 한 조각으로 둔다.
- 조각마다 자기 기능 폴더(`product/features/<기능>-<조각>/`)와 완료 기준을 둔다. 승인된 기준을 문구를 바꾸지 않고 나눠 갖는다. 3개가 안 되는 조각은 다른 조각과 합치거나, 사람이 승인한 기준을 더한다. 같은 기능의 작업은 `acceptance.json` 하나를 함께 고치므로 함께 돌 수 없다.
- 큰 작업의 폴더에는 `intent.md`, `implementation.md`, `progress.md`만 두고 `acceptance.json`은 두지 않는다: 모든 조각이 머지될 때까지 기준 브랜치의 검사가 실패한다. 이 폴더는 첫 조각과 함께 들어간다.
- `TASKS.md`의 조각마다 `depends`, `files`, `feature`를 적는다. `files`에는 테스트와 문서까지 정확한 파일을 적는다. 폴더는 아직 모를 때만 적는다: 같은 폴더를 적은 두 조각은 함께 돌지 않는다.

## 겹치는지 (`task-records.mjs`의 `conflicts`)

`plan`과 자율 작업의 실행기가 같은 함수를 쓴다. 아래 가운데 하나라도 맞으면 함께 하지 않는다.

| 까닭 | 규칙 |
|---|---|
| 순서 | 한쪽이 다른 쪽을 `depends`로 필요로 함. 다른 작업을 거친 것도 |
| 같은 기능 | `feature`가 같음 |
| 같은 파일 | 같은 파일이거나 한쪽이 다른 쪽을 담은 폴더. 대소문자는 가리지 않음(macOS와 Windows의 기본) |
| 모름 | `files`가 없거나, 와일드카드나 절대 경로처럼 보통의 상대 경로가 아닌 것이 있음. 모든 작업과 겹친다고 봄 |

`TASKS.md`와 `CHANGELOG.md`는 세지 않는다. 실제로 바뀐 파일로 다시 보지는 않는다.

## 명령

| 명령 | 하는 일 |
|---|---|
| `plan [--json] <작업…>` | 함께 할 수 있는 작업을 회차로 묶고, 목록 밖의 끝나지 않은 작업을 기다리는 것을 `Waiting`으로, 합치는 순서를 까닭과 파일과 함께 보인다. `depends`가 돌고 돌면 하나씩 둔다 |
| `open <작업> [--model <모델>]` | 새 폴더와 브랜치를 만들고 새 창에서 `claude`를 띄운다 |
| `results [작업…]` | 연 세션들이 남긴 결과와 합치는 순서를 한곳에 보인다. 결과가 없으면 아직 하는 중이라고 한다. 폴더를 지운 세션은 뺀다 |
| `prs [작업…]` | `git.mergeInto`로 가는 열린 PR을 합칠 순서대로 보인다 |

### open

1. `../<프로젝트>-<작업>` 폴더를 `feat/<작업>-<기능>` 브랜치로 만든다. 시작점은 [기준 브랜치](comparison-base.md)이고 추적하지 않는다.
2. `scripts/worktree-deps`로 `node_modules`를 넣는다. 제한은 8분이다: Claude Code의 Bash 도구가 10분에 끊으므로 그 전에 끝나야 한다. 실패해도 창을 열고, 넘기는 글에 다시 하라고 적는다.
3. 커밋하지 않은 기획 폴더가 있으면 새 폴더로 옮긴다. git이 아는 폴더인데 새 폴더에 없으면(기준 브랜치에 아직 없음) 옮기지 않고 알린다.
4. 넘기는 글(`.pmaster/handoff.md`: 작업 줄, 폴더, 앱, 먼저 읽을 문서)을 쓰고 tmux, Herdr, cmux 가운데 지금 있는 터미널에 새 창을 연다. 안쪽 터미널인 tmux를 먼저 본다. 모르는 터미널이거나, `claude`가 없거나, `sessions.newTerminal`이 `false`면 칠 명령을 보여 준다. 창은 `claude`가 끝나도 남는다(`sessions.closeWhenDone`).
   - 참고 문서의 폴더는 분야 이름이 아니라 그 앱의 스택으로 찾는다(`apps.mjs`의 `STACKS`). Next.js 앱은 서버만 고치는 작업에도 `docs/reference-code/frontend/nextjs/`를 알린다: 지침이 한 곳에만 있다. 같은 폴더는 한 번만 적고, 지침이 없는 스택은 말없이 뺀다.
5. 연 기록은 작업마다 파일 하나(`.pmaster/sessions/<작업>.json`)다: 함께 여러 개를 열어도 서로의 기록을 고쳐 쓰지 않는다.

새 창은 사람의 권한 설정을 그대로 쓴다. 권한 옵션을 더하지 않는다. 새 터미널을 더하려면 `scripts/lib/terminals/`에 파일 하나(`name`, `order`, `detect`, `open`)를 둔다.

### results: PR을 쓰지 않는 프로젝트

각 세션의 보고(`.pmaster/session-result.md`)에서 `scripts/land`의 머지 명령을 빼고 여기서 돌릴 순서를 준다. 그 명령은 세션의 폴더에서 돌지 않고, 첫 브랜치 뒤에는 앞으로 감기만으로 합쳐지지 않는다.

- 첫 브랜치는 `git merge --ff-only`(그사이 기준 브랜치가 앞으로 갔으면 이것도 아래처럼). 다음 것부터는 그 폴더에서 리베이스하고 `scripts/verify`를 다시 돌린 뒤 합친다.
- 여기 커밋하지 않은 변경은 공용 stash가 아니라 `.pmaster/before-merge.patch`에 두었다가 마지막에 `git apply --3way`로 되돌린다: stash는 모든 폴더가 함께 쓴다.
- 도중에 다시 돌려도 된다: 이미 합친 브랜치는 건너뛰고, 따로 둔 변경을 덮어쓰지 않는다.

`git.needPR`이면 이 대신 `prs`를 가리킨다.

### prs: 합칠 순서대로 PR 보기

`scripts/pmx-session prs`는 창을 연 기록이 아니라 `TASKS.md`와 GitHub의 열린 PR(100개까지)에서 읽는다. 링크, 바뀌는 내용(파일 수와 줄 수), 검사 결과, 초안이나 충돌, 그 자리인 까닭(`Why here`)이 나온다.

- 작업은 브랜치 이름의 첫 작업 번호로 안다. 포크에서 온 PR은 순서에 넣지 않고 `Not listed:`에 따로 적는다: 누구나 포크의 브랜치에 작업 번호를 붙일 수 있다. 여기 나온 것을 합치라고 하지 않는다.
- 앞 작업이 머지됐는지는 GitHub에 묻는다. 하나를 머지한 직후에는 이 폴더의 `TASKS.md`가 옛것이다.
- 검사는 실패가 하나라도 있으면 실패로 보인다. 다시 돌려 통과했어도 그렇다([작업 목록](status-and-resume.md)의 실패한 PR 줄과 다른 점).
- 하나를 머지할 때마다 다음 브랜치를 새 기준에 맞춰 다시 올리고 `prs`를 다시 본다.

## 자동 머지를 켠 저장소

`git.autoMerge`가 켜져 있으면 AI가 창을 열거나 다른 창을 움직이는 것을 guard가 막는다. 그래서 `plan`은 무엇이 겹치지 않는지와 순서만 보이고 하나씩 하라고 한다. 함께 만들려면 사람이 `/pmx-auto <작업…>`을 친다. 나누기에 "네"라고 한 것은 머지 승인이 아니다: 머지는 사람이 자율 작업을 시작했을 때만 승인된다([정책](../policy/autonomous-merge.md)).

## 확인하지 않은 것과 한계

- `prs`는 가짜 `gh`로만 확인했다(필드 이름은 gh 2.87.3의 도움말과 견줌). 실제 대화에서 AI가 스킬대로 나누기를 보여 주고 묻는지는 보지 않았다. cmux는 문서대로 만들었고 실제 cmux에서는 돌려 보지 않았다.
- 여러 컴퓨터에 나눠 하지 않고, 배포하지 않는다.

왜 이렇게 했나: [git, 세션, 함께 만들기에 관한 결정](../decisions/autonomous-git.md).

원본: `product/features/split-work/`의 기획서와 진행 기록(커밋 30693d4a), `product/features/nextjs-handoff/`의 기획서(커밋 914070dc)
