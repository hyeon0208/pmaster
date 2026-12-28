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
- 비밀 값 검사에는 커밋 번호를 준다. 없는 브랜치 이름을 주면 0개를 검사하고 통과한다.
- github.com만 된다. ssh 설정에서 github.com에 붙인 다른 이름은 `ssh -G`로 알아본다.
- `ai`, `auto`처럼 사람만 친다. guard는 AI가 이 명령을 치는 것과, `git.autoPush`와 상관없이 저장소 만들기·공개 범위 바꾸기·지우기(`gh repo`, `gh api`, GitHub MCP의 `create_repository`)를 막는다(`guard.mjs`의 `changesRepository`).

왜 이렇게 했는지는 `docs/adr/0056-one-command-puts-a-project-on-github.md`.

## 한계

- GitHub Enterprise Server의 주소는 GitHub가 아니라고 거절한다.
- 비밀 값 검사는 커밋 메시지와 `committedEnvFiles`를 보지 않는다. 뒤의 것은 고르기 전에 이름을 보인다.
- 강제 push와 삭제만 막는 규칙은 누가 걸었는지 알 수 없다. 바꿔도 그 두 가지는 그대로 막는다.
- guard는 명령 글만 읽는다. 파일로 넘긴 GraphQL이나 AI가 만든 프로그램은 보지 못한다.

## 확인하지 않은 것

- `scripts/pmx-config github`는 가짜 `gh`와 `ssh`로만 확인했다. 실제 GitHub의 답, https로 올리기, main과 dev를 함께 올렸을 때 GitHub가 고르는 기본 브랜치는 보지 않았다.
- en·zh 글은 원어민이 확인하지 않았다.

원본: `product/features/github-setup/intent.md`
