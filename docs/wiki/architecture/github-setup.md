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

## 시작 전과 끝

- `gh` 로그인을 본다. 올릴 것이 있으면 `workflow` 권한과 로컬 `main` 브랜치도 본다. 없으면 칠 명령을 보이고 멈춘다. git이 2.41보다 오래되면 비밀 값 검사가 일부 파일을 건너뛰므로 올리지 않는다.
- 새 저장소의 이름은 `<로그인>/<폴더 이름>`이고, 묻는 것은 공개인지 비공개인지뿐이다. Enter는 비공개다. 무료 요금제의 비공개 저장소에는 규칙을 걸 수 없다는 것을 고르기 전에 알린다. GitHub가 쓸 수 없는 폴더 이름(한글 등)이면 이름을 적어 달라고 한다.
- 비어 있는 origin에 올릴지 묻는 질문의 Enter는 "아니요"다. 어느 질문이든 입력이 끊기면 만들지도 올리지도 않는다.
- 같은 이름의 저장소가 있으면 남의 것일 수 있으므로 멈추고, 그것을 origin으로 더하는 명령을 보인다. 저장소를 만든 직후 끊겼을 때도 이 명령으로 이어 간다.
- `main`과 `dev`는 `--atomic`으로 함께 올린다. 하나만 올라가면 다음에 "main이 있음"으로 보여 `dev`를 건너뛰게 된다. 첫 push는 pre-push를 건너뛴다: 그 hook은 main push를 막고, 그것이 하는 비밀 값 검사는 이미 했다.
- 끝나면 다음에 칠 명령을 보인다: 자율 작업이 꺼져 있으면 `scripts/pmx-config auto`(`dev`에 합치는 프로젝트에는 보이지 않음: 그 단계를 고를 수 없다), 켜져 있으면 `scripts/pmx-auto check`.

## 지킬 것

- 규칙은 `branchRules`의 답(`why`, [시작](autonomous-start.md)의 표)으로 정한다. `none`이면 걸고, `plan`이면 알리고 성공으로 끝낸다. `partial`은 그대로 두고 빠진 것만 알린다. 다만 그 하나뿐인 규칙이 강제 push와 삭제만 막고(`onlyBlocks`) 이제 PR이 필수인 브랜치면 PR 필수 규칙으로 바꾼다. `unread`와 거절은 실패다.
- GitHub의 rulesets로 건 규칙도 사람이 정한 것으로 보고 그대로 둔다.
- 필수 검사는 GitHub의 그 브랜치에 있는 CI에서 읽는다(`checksAt`). 없는 검사를 필수로 하면 어떤 PR도 머지하지 못한다. 하나도 없으면 PR만 필수로 한다.
- 이미 있는 규칙에 필수 검사가 하나만 있으면 빠진 검사의 이름을 알린다(`branchRules`의 `contexts`).
- 비밀 값 검사에는 커밋 번호를 준다. 없는 브랜치 이름을 주면 0개를 검사하고 통과한다.
- 올리기 전에는 어느 길이든 `tellUpload`가 올라갈 브랜치, 커밋에 있는 모든 `.env` 파일(뒤에 지운 것도), 남이 볼 수 있는 곳이면 이메일을 보인다. 검사는 보통의 비밀번호를 알아보지 못한다.
- 로그인과 권한은 `gh api user`의 답으로 본다. `gh auth status`는 쓰지 않는 계정이나 다른 서버의 로그인이 만료되어도 실패한다.
- github.com만 된다. ssh 설정에서 github.com에 붙인 다른 이름은 `ssh -G`로 알아본다.
- `ai`, `auto`처럼 사람만 친다. guard는 AI가 이 명령을 치는 것과, `git.autoPush`와 상관없이 저장소 만들기·공개 범위 바꾸기·지우기(`gh repo`, `gh api`, GitHub MCP의 `create_repository`)를 막는다(`guard.mjs`의 `changesRepository`). `gh api`는 글에서 낱말을 찾지 않고 `gh`처럼 인자를 읽어(`apiCall`) 주소, 방법, 필드 이름으로 판단한다: 이름이나 설명에 든 낱말로 판단이 바뀌지 않게 한다.
  - 주소에 셸이나 xargs가 나중에 채우는 부분(`$REPO`, `$(…)`, `{}`)이 있으면 그 자리에 무엇이든 올 수 있다고 보고(`apiAddress`, `couldBe`), 저장소 자신의 주소가 될 수 있으면 같은 규칙을 쓴다. `repos/$REPO/issues`처럼 그 아래 것을 다루는 호출은 막지 않는다.
- `scripts/pmx-init --github`는 비밀 값 검사와 공개·비공개 질문 없이 올리는 옛 길이다. Claude Code 안에서는 아무것도 만들기 전에 거절하고, `/pmx-start`도 쓰지 않는다.
- 저장소를 만든 뒤에 멈추면 "바꾼 것은 없습니다"를 붙이지 않는다(`stopped`).

왜 이렇게 했는지는 `docs/adr/0056-one-command-puts-a-project-on-github.md`와 [결정](../decisions/projects.md).

## 한계

- GitHub Enterprise Server의 주소는 GitHub가 아니라고 거절한다.
- 비밀 값 검사는 커밋 메시지와 `committedEnvFiles`를 보지 않는다. 뒤의 것은 올리기 전에 이름을 보인다: 프로젝트가 일부러 커밋하기로 한 파일이라 pre-commit, pre-push, CI의 검사도 보지 않는다.
- 강제 push와 삭제만 막는 규칙은 누가 걸었는지 알 수 없다. 바꿔도 그 두 가지는 그대로 막는다.
- guard는 명령 글을 읽는 첫 겹이라 모든 우회를 막지는 못한다.

## 확인하지 않은 것

- `scripts/pmx-config github`는 가짜 `gh`와 `ssh`로만 확인했다. 실제 GitHub의 답, https로 올리기, main과 dev를 함께 올렸을 때 GitHub가 고르는 기본 브랜치는 보지 않았다.
- en·zh 글은 원어민이 확인하지 않았다.

원본: 기획서와 검토 기록(커밋 914070dc) `product/features/github-setup/`
