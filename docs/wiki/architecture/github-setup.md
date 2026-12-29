---
description: scripts/pmx-config github가 GitHub 저장소를 만들고 main을 올리고 보호 규칙을 거는 법과, guard가 AI의 GitHub 쓰기(MCP, gh, gh api)를 git 설정에 맞추는 법
paths:
  - scripts/lib/github-setup.mjs
  - scripts/lib/guard.mjs
---
# GitHub에 올리고 규칙 걸기

사람이 터미널에서 `scripts/pmx-config github [주인/이름]`을 친다. `github-setup.mjs`가 origin의 상태를 보고 남은 것만 하므로, 실패한 뒤 같은 명령으로 이어 간다.

```mermaid
flowchart TD
  A[scripts/pmx-config github] --> O{origin}
  O -->|"다른 브랜치만 있음, GitHub가 아님, 읽지 못함, 친 이름과 다름"| X[까닭을 알리고 멈춤]
  O -->|main이 있음| F[main을 받아 옴. 아무것도 올리지 않음] --> R
  O -->|없음| S1[비밀 값 검사] --> Q[공개·비공개를 물음] --> M[gh repo create] --> P
  O -->|비어 있음| S2[비밀 값 검사] --> Q2["공개이거나 남의 것이면 한 번 물음"] --> P
  P["올릴 주소를 확인하고 검사한 커밋을 push (main과 dev를 한 번에)"] --> R[브랜치마다 규칙]
```

## 지킬 것

- 규칙은 `branchRules`의 답(`why`, [시작과 알림](autonomous-start.md)의 표)으로 정한다. `none`이면 걸고, `plan`이면 알리고 성공으로 끝낸다. `partial`은 그대로 두고 빠진 것만 알린다. 다만 그 하나뿐인 규칙이 강제 push와 삭제만 막고(`onlyBlocks`) 이제 PR이 필수인 브랜치면 PR 필수 규칙으로 바꾼다. `unread`와 거절은 실패다.
- 필수 검사는 GitHub의 그 브랜치에 있는 CI에서 읽는다(`checksAt`).
- 이미 있는 규칙에 필수 검사가 하나만 있으면 빠진 검사의 이름을 알린다(`branchRules`의 `contexts`).
- 비밀 값 검사에는 커밋 번호를 준다. 없는 브랜치 이름을 주면 0개를 검사하고 통과한다.
- 올리기 전에는 어느 길이든 `tellUpload`가 올라갈 브랜치, 커밋에 있는 모든 `.env` 파일(뒤에 지운 것도), 남이 볼 수 있는 곳이면 이메일을 보인다. 검사는 보통의 비밀번호를 알아보지 못한다.
- 로그인과 권한은 `gh api user`의 답으로 본다(`auto/ci.mjs`의 `accountOf`, `scripts/pmx-auto check`도 씀). `gh auth status`는 쓰지 않는 계정이나 다른 서버의 로그인이 만료되어도 실패한다.
- github.com만 된다. ssh 설정에서 github.com에 붙인 다른 이름은 `ssh -G`로 알아본다.
- `ai`, `auto`처럼 사람만 친다. guard는 AI가 이 명령을 치는 것과, `git.autoPush`와 상관없이 저장소 만들기·공개 범위 바꾸기·다른 주인에게 넘기기·지우기(`gh repo`, `gh api`, GitHub MCP의 `create_repository`)를 막는다(`guard.mjs`의 `GH_WRITES`, `GRAPHQL_WRITES`, `gh api`의 주소는 `changesRepository`). `gh api`는 글에서 낱말을 찾지 않고 `gh`처럼 인자를 읽어(`apiCall`) 주소, 방법, 필드 이름으로 판단한다: 이름이나 설명에 든 낱말로 판단이 바뀌지 않게 한다.
  - 주소에 셸이나 xargs가 나중에 채우는 부분(`$REPO`, `$(…)`, `{}`)이 있으면 그 자리에 무엇이든 올 수 있다고 보고(`apiAddress`, `couldBe`), 저장소 자신의 주소가 될 수 있으면 같은 규칙을 쓴다. `repos/$REPO/issues`처럼 그 아래 것을 다루는 호출은 막지 않는다.
- pmaster가 GitHub에 올리는 길은 이 명령 하나다. `scripts/pmx-init --github`는 없앴고, 치면 아무것도 만들지 않고 이 명령을 알린다. 다만 답 파일로 만든 프로젝트에는 `pmx-init`이 사람이 손으로 칠 명령도 보인다. 그 길에는 비밀 값 검사가 없다.
- 저장소를 만든 뒤에 멈추면 "바꾼 것은 없습니다"를 붙이지 않는다(`stopped`).

왜 이렇게 했는지는 `docs/adr/0056-one-command-puts-a-project-on-github.md`.

## AI가 GitHub에 쓰는 것 (T-233, `docs/adr/0063`)

어느 도구로 하든 같은 일은 같은 규칙을 따른다. 규칙은 `guard.mjs`의 `GITHUB_WRITES` 하나이고, 어느 호출이 어느 일인지는 도구마다 표가 있다: `MCP_WRITES`(MCP), `GH_WRITES`(`gh`), `API_WRITES`(`gh api`의 주소), `GRAPHQL_WRITES`(mutation).

| 일 | 판정 |
|---|---|
| 머지, 자동 머지 켜기, 보호 규칙 바꾸기 | 늘 막음 |
| 파일이나 커밋을 GitHub에 바로 쓰기 | 늘 막음. pre-push의 비밀 값 검사를 지나지 않으므로 `git push`를 쓰게 함 |
| gist 만들기와 고치기, `gh` 별칭 만들기, 저장소 넘기기 | 늘 막음. 사람이 함 |
| 어느 브랜치에 쓰는지 호출에 없는 것(PR 브랜치 맞추기, 다른 저장소와 맞추기, PR을 닫으며 브랜치 지우기) | 늘 막음. `dev`일 수 있음. 로컬에서 합친 뒤 `git push` |
| 브랜치 만들기(이슈에서 만들기 포함), 옮기기, 지우기 | `git.autoPush`를 따름. 켜져 있어도 `main`, `dev`, 강제로 옮기기, 읽을 수 없는 이름은 막음 |
| PR 열기, GitHub의 AI에게 PR 맡기기 | `git.autoPush`를 따름 |
| 읽기, 이슈, 댓글(PR 줄 댓글 포함), PR 닫기, 포크 | 통과 |

- `gh api`는 두 겹으로 본다. 첫 겹(`NEVER_WRITTEN`)은 머지, 보호 규칙, 넘기기다: 주소에 그 이름이 있으면, 주소의 앞부분이나 옵션을 어떻게 적었든 분명한 읽기만 통과한다. 분명한 읽기(`isPlainRead`)는 주소 하나, 아는 옵션, GET뿐이고 셸이 따옴표 없이 채우는 부분이 없는 것이다. 표에 없는 주소나 모르는 옵션이 있으면 막는 쪽으로 틀린다. 저장소, 라벨, 워크플로 파일처럼 사람이 짓는 이름은 그것이 설 자리에 있을 때만 뺀다(`OWNER_PART`, `GIVEN_NAME_BELOW`): 브랜치 이름에도 같은 낱말이 들 수 있다. 둘째 겹은 `git.autoPush`에 따라 달라지는 일의 표(`API_WRITES`)다.
- 셸이 낱말 하나를 여럿으로 나눌 수 있는지는 파서가 따옴표를 보고 정해 넘긴다(`splits`, `whole`, `maySplit`). 그래서 작은따옴표 안의 셸 코드가 든 댓글은 통과한다. 변수는 큰따옴표로 감싸야 한 낱말이고, 그 안에서도 `ONE_WORD`에 적힌 꼴만 한 낱말로 본다. 파서와 `gh` 규칙(`isList`)이 이 목록 하나를 함께 쓴다. 꼴을 더할 때는 bash와 zsh에서 배열을 넣어 정말 한 낱말인지 먼저 돌려 본다. 중괄호는 짝을 세지 않는다(`hasBraceList`): 셸마다 짝을 다르게 짓는다. `eval`이나 `sh -c`의 글에 바깥 셸, xargs, find가 채운 부분이 있으면 그 안의 따옴표를 믿지 않는다(`isFilled`).
- 파서가 잘못 읽을 수 있는 셸 문법에서는 예전의 낱말 찾기 규칙(`checkApiText`)도 함께 쓴다. 평범한 문법만 쓴 명령인지는 `isPlainText`가 정한다: 모르는 글자가 하나라도 있으면 평범하지 않다고 본다. 그래서 새로 읽는 법이 틀려도 예전에 막던 쓰기가 풀리지 않는다. `isPlainText`가 받아들이는 문법을 파서가 bash와 zsh처럼 읽는지는 테스트(`whatever counts as plain shell syntax`)가 무작위 명령을 두 셸에서 돌려 견준다. 문법을 더하면 그 조각을 `PIECES`에도 더한다.
- 셸처럼 정확히 읽도록 파서를 고칠 때는 마지막 읽기(`opened: "shell"`)만 고친다. 파서는 GitHub만이 아니라 guard의 모든 규칙이 쓴다. 앞의 두 읽기를 그대로 두면 새 읽기가 틀려도 막던 것이 풀리지 않는다.
- 낱말을 읽는 일은 길이에 비례하는 시간에 끝나야 한다. hook은 10초가 지나면 아무것도 막지 못한다. 정규식을 더하면 긴 낱말의 테스트(`a long word is judged in time`)에 꼴을 하나 더한다. 호출마다 명령 전체를 다시 읽지 않는다(`neverWrittenIn`은 한 번만 찾음, `many calls are judged in time`).
- GraphQL의 질문이 필드에 없으면(`@-`, `@파일`, `--input`) 명령 글 전체에서 mutation을 찾는다. mutation의 이름을 셸이 채우면 막고, 브랜치 이름이 GraphQL 변수면 그 이름의 필드 값을 본다(`graphqlNames`). 질문이 글 그대로인지는 파서가 정한다(`literal`). 글 그대로면 그 안의 주석과 따옴표 안의 글은 보지 않는다.
- 새 도구나 주소는 맞는 표에 한 줄을 더한다. 글에서 낱말을 찾는 규칙을 따로 만들지 않는다: 댓글은 막고 쓰기는 지나가게 된다.
- MCP 도구는 서버 이름에 github가 있거나 `owner`와 `repo`를 함께 받을 때만 본다. 파일 도구에도 `delete_file`이 있다.
- 셸이 나중에 채우는 주소는 남은 글에 그 일의 이름(`name`)이 있거나, 그 일에만 쓰는 필드(`tell`)가 있을 때 막는다. 그래서 주소를 통째로 변수에 담은 댓글은 통과한다. 뒤에 다른 이름이 적힌 POST는 필드로 보지 않는다: 반응(`reactions`)도 `content`를 쓴다. 쓰기의 주소가 통째로 변수면 명령의 다른 낱말에서 늘 막는 주소를 찾는다(`neverWrittenIn`).
- `gh api` 호출은 `apiCall`이 읽고, 그 결과를 표와 저장소 규칙이 함께 쓴다. `api` 앞에 적은 옵션도 읽는다. 셸이나 xargs가 채우는 낱말이 옵션일 수 있으면(`isOpenEnded`) 읽기라도 막고, 주소와 옵션을 적으라고 알린다. `gh`의 다른 명령은 묶음과 동사를 읽을 수 있는 대로 모두 본다(`ghReadings`). 첫 낱말을 셸이 채우고 나머지가 API 호출의 꼴이면 `gh api`로도 본다(`checkMaybeApi`). 묶음이나 동사를 중괄호 목록으로 적으면 막는다.
- 주소의 서버 이름과 `?` 뒤는 적힌 글에서 먼저 자르고 그다음에 `%` 글자를 푼다. 순서를 바꾸면 이름의 일부를 버린다.
- 이슈에서 만드는 브랜치는 이름을 적었을 때만 이름을 본다. 적지 않으면 GitHub가 이슈 제목으로 짓는다.
- 방법을 읽는 법은 한쪽으로만 틀린다: 헤더는 읽기를 쓰기로 보게 할 수 있어도 쓰기를 읽기로 보게 하지 못한다. GitHub Enterprise의 주소(`/api/v3`)도 같은 표로 본다.
- 자율 작업의 리더 세션은 `git.autoPush`가 false로 읽힌다(`contextFor`).

## 한계

- GitHub Enterprise Server의 주소는 GitHub가 아니라고 거절한다.
- 비밀 값 검사는 커밋 메시지와 `committedEnvFiles`를 보지 않는다. 뒤의 것은 올리기 전에 이름을 보인다: 프로젝트가 일부러 커밋하기로 한 파일이라 pre-commit, pre-push, CI의 검사도 보지 않는다.
- 강제 push와 삭제만 막는 규칙은 누가 걸었는지 알 수 없다. 바꿔도 그 두 가지는 그대로 막는다.
- guard는 명령 글만 읽는다. 파일로 넘긴 GraphQL이나 AI가 만든 프로그램은 보지 못하고, GitHub의 AI에게 일을 맡기는 모든 길을 보지도 않는다. 그 겹 뒤에는 GitHub의 보호 규칙이 있어야 한다.
- 릴리즈, PR 고치기, 리뷰와 승인은 위 표에 없다: push와 PR 열기의 일이 아니라 따로 정할 정책이다.

## 확인하지 않은 것

- `scripts/pmx-config github`는 가짜 `gh`와 `ssh`로만 확인했다. 실제 GitHub의 답, https로 올리기, main과 dev를 함께 올렸을 때 GitHub가 고르는 기본 브랜치는 보지 않았다.
- GitHub MCP 도구의 이름과 인자는 공식 서버의 문서로만 확인했다. 실제 서버로 막히는 것은 보지 않았다.
- en·zh 글은 원어민이 확인하지 않았다.

원본: `product/features/github-setup/intent.md`, `product/features/github-tools-follow-git/intent.md`
