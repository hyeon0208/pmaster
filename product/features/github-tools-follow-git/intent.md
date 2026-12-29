# GitHub 도구도 push와 PR 설정을 따르기 (github-tools-follow-git) intent

- 상태: 자율 작업이 씀 (2026-12-29), 사람이 보지 않음
- TASKS.md T-233. 사람이 직접 돌려 보는 ②는 이 작업에서 빼고 TASKS.md에 남김

인터뷰 생략: 누가, 왜, 무엇을 정할지가 작업 줄에 있음.

## 한 장 요약

- 무엇·누구: `git.autoPush`를 꺼 둔 사람은 AI가 GitHub에 커밋도 PR도 올리지 않는다고 믿는다(이슈와 댓글은 이 설정과 상관없음). 그런데 guard는 `git push`와 `gh pr create`만 막고, 같은 일을 하는 GitHub MCP 도구와 `gh api` 일부는 지나간다. 어느 도구를 쓰든 설정이 같은 뜻이 되게 한다.
- 성공 기준: 아래 표의 일을 GitHub MCP, `gh`, `gh api`(GraphQL 포함) 가운데 무엇으로 하든 판정이 같다. 지금 막는 쓰기는 PR 줄 댓글과, 글에 낱말만 든 호출 말고는 풀리지 않는다. 읽는 호출은 지금 막히던 것도 통과한다. 다만 `gh api`에서 셸이 따옴표 없이 채우는 부분이 옵션일 수 있거나, 그 주소가 늘 막는 일(머지, 보호 규칙, 넘기기)의 것이면 읽기라도 막고 큰따옴표를 쓰라고 알린다(코드 검토에서 더함).
- 결정표 (독립 의견 셋이 일곱 질문에 모두 같은 답. 질문은 `questions.md`):

| 항목 | 결정 | 근거 |
|---|---|---|
| 파일을 바로 올리거나 지우기 | 설정과 상관없이 막고 `git push`를 쓰라고 알림 | 비밀 값 검사(pre-commit, pre-push)를 지나지 않음. `git send-pack`을 막는 까닭과 같음. autoPush가 true면 `git push`가 열려 있음 |
| 브랜치 만들기, PR 열기 | `git.autoPush`를 따름. 만들거나 옮기는 브랜치가 `main`이나 `dev`면 늘 막음(PR의 기준 브랜치로 적는 것은 괜찮음) | `git push`, `gh pr create`와 같은 일 |
| PR 브랜치 맞추기처럼 어느 브랜치에 쓰는지 호출에 없는 것 | 설정과 상관없이 막고, 로컬에서 합친 뒤 `git push`를 쓰라고 알림 | `dev`일 수 있는데 guard는 모름. 잃는 기능이 없음 |
| gist 만들기와 고치기 | 늘 막음 | 파일이 비밀 값 검사 없이 올라감. 이전 세션에서 쓴 적이 없음 |
| 머지, 자동 머지 켜기 | 늘 막음 | `gh pr merge`와 같음. `needPR`이 false여도 AI가 머지해도 된다는 뜻이 아님 |
| 사람만 할 저장소 동작 | 다른 주인에게 넘기기와 `gh` 별칭 만들기를 더함. 포크, 이름 바꾸기, 보관은 그대로 통과 | 넘기기는 혼자 되돌리지 못하고 별칭은 막는 명령을 숨김. 나머지는 되돌릴 수 있음 |
| `scripts/pmx-auto check`의 로그인 | 지금 쓰는 계정만 봄. 권한을 알려 주지 않는 토큰이면 `workflow` 권한은 `?` | 쓰지 않는 계정이 만료되어 자율 작업을 시작하지 못함 |
| `scripts/pmx-init --github` | 없앰. 치면 아무것도 만들지 않고 `scripts/pmx-config github`를 알림 | 비밀 값 검사도 질문도 없이 올리는 두 번째 길 |
| guard의 `gh api` 규칙 | `apiCall`로 읽은 주소, 방법, 필드로 판단하고 MCP와 같은 규칙을 씀 | 글에서 낱말을 찾아 댓글은 막고 `main`에 쓰는 것은 지나감 |

- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음
- 검토: `cross-review.md`

## 무엇

guard는 GitHub에 쓰는 일을 다음으로 나눈다.

| 하는 일 | GitHub MCP | `gh` | `gh api` | GraphQL | 판정 |
|---|---|---|---|---|---|
| 머지 | `merge_pull_request`, `enable_pull_request_auto_merge` | `pr merge` | `pulls/N/merge`, `merges` | `mergePullRequest`, `enablePullRequestAutoMerge`, `enqueuePullRequest`, `mergeBranch` | 늘 막음 |
| 파일이나 커밋 올리기 | `push_files`, `create_or_update_file`, `delete_file`, `create_gist`, `update_gist` | `gist create`, `gist edit` | `contents`, `gists`, `git/blobs`, `git/trees`, `git/commits`, `git/tags` | `createCommitOnBranch` | 늘 막음. autoPush가 true면 `git push`를 쓰라고 알림(gist는 사람이 만든다고 알림) |
| 브랜치 만들기, 옮기기, 지우기 | `create_branch` | | `git/refs` | `createRef`, `updateRef`, `updateRefs`, `deleteRef` | autoPush를 따름. true여도 `main`, `dev`, 강제로 옮기기, 읽을 수 없는 브랜치는 막음 |
| 어느 브랜치인지 모르는 채 옮기기 | `update_pull_request_branch` | `pr update-branch`, 대상 저장소를 적은 `repo sync` | `pulls/N/update-branch`, `merge-upstream`, `branches/B/rename` | `updatePullRequestBranch` | 늘 막음. autoPush가 true면 `git push`를 쓰라고 알림 |
| PR 열기, GitHub의 AI에게 PR을 맡기기 | `create_pull_request`, `create_pull_request_with_copilot`, `assign_copilot_to_issue` | `pr create`, `pr new`, `pr revert`, `agent-task create` | `pulls`에 만들기 | `createPullRequest`, `revertPullRequest` | autoPush를 따름 |
| PR 고치기와 닫기, 리뷰 올리기 | (보지 않음) | (보지 않음) | `pulls/N`, `pulls/N/reviews` | (보지 않음) | 지금 그대로: `gh api`만 autoPush가 false면 막음 |
| PR 줄 댓글 | | | `pulls/N/comments`, `pulls/comments/ID` | | 통과 |
| 보호 규칙 | | | `protection`, `rulesets` | 그 규칙을 만들고 고치고 지우는 mutation | 늘 막음 |
| 저장소 넘기기 | | | `transfer` | | 사람만 |

- MCP 도구는 이름의 마지막 부분으로 알아본다. 이름이 같은 다른 도구(파일 도구의 `delete_file`)를 막지 않도록, 서버 이름에 github가 있거나 `owner`와 `repo`를 함께 받을 때만 본다. GitHub가 아니어도 `owner`와 `repo`를 받는 저장소 서버(Gitea 같은 것)에서는 같은 일이므로 같은 규칙이 맞고, 틀리면 막는 쪽이다.
- 주소를 셸이 나중에 채우면 `*`로 보고, 남은 글로 알 수 있으면 같은 규칙을 쓴다. 주소를 통째로 변수에 담았으면 그 일에만 쓰는 필드(`content`, `sha`, `head`, `merge_method`)가 있을 때 막는다. 댓글은 `body`, `commit_id`, `path`를 쓰므로 그대로 통과한다. 같은 이름의 필드를 쓰는 다른 쓰기는 함께 막힐 수 있고, 주소를 적으면 풀린다.
- 자율 작업의 리더 세션은 `autoPush`가 false로 읽히므로 이 도구들도 모두 막힌다.
- 막을 때는 대신 할 일을 한 줄로 알려 준다.

`scripts/pmx-auto check`: 로그인되지 않았으면 ✗와 `gh auth login`, GitHub가 답하지 않았으면 ✗와 GitHub의 답, 권한을 알려 주지 않는 토큰(fine-grained)이면 `workflow` 권한이 `?`다. `?`는 시작을 막지 않고 까닭만 보여 준다. 지금 쓰는 계정은 `gh`가 고르는 계정이다(환경 변수의 토큰이 있으면 그 토큰).

`scripts/pmx-init --github …`: 2로 끝나고 폴더를 만들지 않는다. 답 파일로 만든 뒤 손으로 칠 명령을 보여 주는 것은 그대로다.

## 왜

설정을 끈 사람이 기대하는 것은 "AI가 올리지 않는다"이지 "`git push`라는 명령을 치지 않는다"가 아니다. 공개 저장소에 올라간 비밀 값은 되돌릴 수 없다.

## 확인하는 법 (완료 기준에 넣을 수 없는 것)

이 컴퓨터에 남은 이전 세션의 `gh` 명령 1,054개를 고치기 전과 후의 guard에 글로 넣어 견준다. 풀린 것은 읽는 호출, PR 줄 댓글, 글에 낱말만 든 것뿐이어야 하고, 새로 막힌 것은 이유별로 본다. 개수만 적는다. 이 컴퓨터에서만 할 수 있으므로 덤이고, 다시 해 볼 수 있는 확인은 완료 기준의 테스트에 있는 쓰기의 표다.

## 범위 밖

- ② 실제 GitHub에서 `scripts/pmx-config github`를 사람이 돌려 보기: TASKS.md에 남긴다
- 파일로 넘긴 GraphQL, `curl`, AI가 만든 프로그램: guard는 명령 글만 읽는다
- 이슈, 댓글, 리뷰, 릴리즈, 워크플로 실행: push도 PR 열기도 머지도 아님. 릴리즈에 붙이는 파일은 비밀 값 검사를 지나지 않음
- GitHub의 AI에게 일을 맡기는 길 전부: 표에 있는 것만 봄
- GitHub가 아닌 서버의 MCP 도구

## 용어

없음

## 결정

위 결정표와 progress.md의 `decision` 줄. 결정 기록은 `docs/adr/`에 새로 쓴다.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- PR 브랜치 맞추기는 늘 막음 (추정): 첫 의견은 둘이 autoPush를 따르자고 했으나, 기획 검토자 둘이 `dev`에 쓸 수 있다고 짚음. `main`과 `dev`에 바로 쓰지 않는 규칙이 먼저임
- gist는 늘 막고 릴리즈 파일은 범위 밖 (추정): gist는 파일을 올리는 것이 전부이고, 릴리즈는 사람이 시키는 다른 일임
- 파일로 넘긴 GraphQL은 막지 않음 (추정): 의견 하나는 막자고 함. 읽기만 하는 질문도 파일로 넘기므로 지금처럼 한계로 둠
- autoPush가 false일 때 PR 리뷰를 `gh api`로 올리는 것은 지금처럼 막음 (추정): 지금 막는 쓰기를 풀지 않으려는 것. PR 승인을 도구마다 막는 것은 push와 PR 설정의 일이 아니어서 넣지 않음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음
