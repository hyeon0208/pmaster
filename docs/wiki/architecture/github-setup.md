---
description: scripts/pmx-config github가 GitHub 저장소를 만들고 main을 올리고 보호 규칙을 거는 법: 상태마다 하는 일, 규칙을 바꾸는 때, AI를 막는 것
paths:
  - scripts/lib/github-setup.mjs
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
- 로그인과 권한은 `gh api user`의 답으로 본다. `gh auth status`는 쓰지 않는 계정이나 다른 서버의 로그인이 만료되어도 실패한다.
- github.com만 된다. ssh 설정에서 github.com에 붙인 다른 이름은 `ssh -G`로 알아본다.
- `ai`, `auto`처럼 사람만 친다. guard는 AI가 이 명령을 치는 것과, `git.autoPush`와 상관없이 저장소 만들기·공개 범위 바꾸기·지우기(`gh repo`, `gh api`, GitHub MCP의 `create_repository`)를 막는다(`guard.mjs`의 `changesRepository`). `gh api`는 글에서 낱말을 찾지 않고 `gh`처럼 인자를 읽어(`apiCall`) 주소, 방법, 필드 이름으로 판단한다: 이름이나 설명에 든 낱말로 판단이 바뀌지 않게 한다.
  - 주소에 셸이나 xargs가 나중에 채우는 부분(`$REPO`, `$(…)`, `{}`)이 있으면 그 자리에 무엇이든 올 수 있다고 보고(`apiAddress`, `couldBe`), 저장소 자신의 주소가 될 수 있으면 같은 규칙을 쓴다. `repos/$REPO/issues`처럼 그 아래 것을 다루는 호출은 막지 않는다.
- `scripts/pmx-init --github`는 비밀 값 검사도 질문도 없이 올리는 옛 길이다. Claude Code 안에서는 아무것도 만들기 전에 거절하고, `/pmx-start`도 쓰지 않는다.
- 저장소를 만든 뒤에 멈추면 "바꾼 것은 없습니다"를 붙이지 않는다(`stopped`).

왜 이렇게 했는지는 `docs/adr/0056-one-command-puts-a-project-on-github.md`.

## 한계

- GitHub Enterprise Server의 주소는 GitHub가 아니라고 거절한다.
- 비밀 값 검사는 커밋 메시지와 `committedEnvFiles`를 보지 않는다. 뒤의 것은 올리기 전에 이름을 보인다: 프로젝트가 일부러 커밋하기로 한 파일이라 pre-commit, pre-push, CI의 검사도 보지 않는다.
- 강제 push와 삭제만 막는 규칙은 누가 걸었는지 알 수 없다. 바꿔도 그 두 가지는 그대로 막는다.
- guard는 명령 글만 읽는다. 파일로 넘긴 GraphQL이나 AI가 만든 프로그램은 보지 못한다.

## 확인하지 않은 것

- `scripts/pmx-config github`는 가짜 `gh`와 `ssh`로만 확인했다. 실제 GitHub의 답, https로 올리기, main과 dev를 함께 올렸을 때 GitHub가 고르는 기본 브랜치는 보지 않았다.
- en·zh 글은 원어민이 확인하지 않았다.

원본: `product/features/github-setup/intent.md`
