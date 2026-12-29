---
description: Read when you wonder why the guard refuses a GitHub MCP tool or a gh api call, why a file or a pull request branch is only updated with git push, or want to add a GitHub tool or address to its tables.
---
# 0063 AI가 GitHub에 쓰는 것은 어느 도구로 하든 git 설정을 따른다

- 날짜: 2026-12-29
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/github-tools-follow-git/` (TASKS.md T-233)

## 맥락

`git.autoPush`를 꺼 둔 사람은 AI가 커밋도 PR도 올리지 않는다고 믿는다. guard는 `git push`와 `gh pr create`는 막았지만 같은 일을 하는 GitHub MCP 도구와 `gh api`의 일부는 보지 않았다. `gh api`의 규칙은 글에서 낱말을 찾아서, 본문에 낱말이 든 댓글은 막고 다르게 적은 쓰기는 놓쳤다.

## 선택지

| 무엇 | 고른 것 | 고르지 않은 것 |
|---|---|---|
| 파일을 GitHub에 바로 쓰기 | 설정과 상관없이 막고 `git push`를 알림 | `git.autoPush`를 따름: 비밀 값 검사를 지나지 않음 |
| 브랜치 만들기, PR 열기 | `git.autoPush`를 따름 | 늘 막음: 설정을 켠 사람의 평소 일이 막힘 |
| PR 브랜치 맞추기 | 늘 막고, 로컬에서 합친 뒤 `git push` | `git.autoPush`를 따름: 호출에 브랜치 이름이 없어 `dev`에 쓸 수 있음 |
| 머지 | 늘 막음 | `git.needPR`을 따름: false는 사람이 로컬에서 머지한다는 뜻임 |
| 사람만 할 저장소 동작 | 만들기, 공개 범위, 지우기에 넘기기와 `gh` 별칭을 더함 | 포크, 이름 바꾸기, 보관도 막음: 되돌릴 수 있음 |
| `gh api`를 읽는 법 | 주소, 방법, 필드의 표 | 낱말 찾기를 늘림: 잘못 막는 것과 놓치는 것이 함께 늘어남 |
| `scripts/pmx-init --github` | 없앰 | 남김: 비밀 값 검사도 질문도 없이 올리는 두 번째 길 |
| `scripts/pmx-auto check`의 로그인 | 지금 쓰는 계정만 | `gh auth status`: 쓰지 않는 계정의 만료로 시작하지 못함 |

## 결정

- 일의 종류마다 규칙 하나(`GITHUB_WRITES`)를 두고, MCP 도구, `gh`, `gh api`의 주소, GraphQL mutation의 표가 그것을 가리킨다. 도구나 주소를 더할 때는 표에 한 줄을 더한다.
- 머지, 보호 규칙, 넘기기는 표보다 먼저 주소의 이름만으로 막고, 분명한 읽기만 통과시킨다. 표나 읽는 법에 빈틈이 있어도 늘 막을 일은 막히게 하려는 것이다. 분명한 읽기는 주소 하나와 아는 옵션만 있고, 셸이 여러 낱말로 만들 수 있는 부분이 없는 호출이다. 한 낱말로 남는 꼴을 적어 두고, 모르는 꼴은 여럿이 될 수 있다고 본다. 그래서 `gh api repos/$REPO/rulesets` 같은 읽기는 큰따옴표를 붙여야 통과한다.
- 읽을 수 없는 것은 그 일일 수 있을 때만 막는다. 이슈와 댓글은 주소를 변수에 담아도 통과한다.
- 셸 문법이 평범하지 않은 명령에는 예전의 낱말 찾기 규칙도 함께 쓴다. 읽는 법이 틀려도 예전에 막던 쓰기가 풀리지 않게 하려는 것이다. 그런 명령에서는 본문의 낱말 때문에 댓글이 막힐 수 있고, 평범하게 적으면 통과한다.
- `scripts/pmx-init --github`를 치면 아무것도 만들지 않고 `scripts/pmx-config github`를 알린다. 손으로 칠 명령을 보여 주는 것은 그대로다.
- 권한을 알려 주지 않는 토큰이면 `workflow` 권한을 `?`로 보이고 시작은 막지 않는다.

## 결과

- `gh pr close --delete-branch`도 같은 까닭으로 막는다. PR만 닫는 것은 통과한다.
- `gh pr update-branch`를 쓰던 AI는 `git merge`와 `git push`로 같은 일을 한다.
- 이전 세션의 `gh` 명령 1,054개를 두 설정으로 견주었을 때 풀린 것은 0개, 새로 막힌 것은 21개이고 모두 PR 브랜치 맞추기였다.
- guard는 명령 글을 읽는 첫 겹이다. 파일로 넘긴 GraphQL과 AI가 만든 프로그램은 보지 못하므로 GitHub의 보호 규칙이 함께 있어야 한다.
- PR 승인을 AI에게 허락할지는 정하지 않았다. push와 PR 설정의 일이 아니라 새 정책이다.
