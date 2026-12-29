# github-tools-follow-git 결정할 질문 (T-233)

guard(`scripts/lib/guard.mjs`)는 AI가 도구를 쓰기 전에 보는 첫 겹이다. `git push`와 `gh pr create`는 `git.autoPush`가 false면 막고, `main`과 `dev`에 바로 올리는 것과 머지는 설정과 상관없이 막는다. 그런데 같은 일을 하는 GitHub MCP 도구는 저장소 만들기(`create_repository`)만 막는다. 목표: GitHub 도구도 push와 PR 설정을 따른다. 앞선 결정은 `docs/adr/0056-one-command-puts-a-project-on-github.md`.

이 컴퓨터에 남은 이전 세션에서 GitHub MCP 도구를 부른 것은 0번이고, `gh`가 든 서로 다른 명령은 1,054개다. guard는 연결한 다른 프로젝트에서도 돈다.

## Q1. MCP로 파일을 올리거나 지우기 (`push_files`, `create_or_update_file`, `delete_file`), `git.autoPush`가 true일 때
false면 막는 것은 정해져 있다. `main`과 `dev`로 올리는 것도 늘 막는다. true이고 작업 브랜치일 때가 질문이다. 이 도구들은 이 컴퓨터의 커밋을 거치지 않으므로 pre-commit과 pre-push의 비밀 값 검사를 지나지 않는다. 같은 까닭으로 `git send-pack`은 지금도 설정과 상관없이 막고 `git push`를 쓰라고 한다.
- a (추천): 설정과 상관없이 막고 `git push`를 쓰라고 알린다. autoPush가 true면 `git push`가 열려 있어 잃는 것이 없다.
- b: 작업 브랜치면 통과시키고, 파일마다 보호 파일과 `.env`인지만 본다.

## Q2. MCP로 브랜치 만들기, PR 열기, PR 브랜치를 기준 브랜치로 맞추기 (`create_branch`, `create_pull_request`, `update_pull_request_branch`)
- a (추천): `git.autoPush`를 따른다. `main`이나 `dev`라는 이름의 브랜치 만들기는 늘 막는다. 같은 일을 하는 `gh pr new`(`create`의 다른 이름)와 `gh pr update-branch`도 같은 규칙으로 본다.
- b: 브랜치 만들기는 새 내용을 올리지 않으므로 통과시킨다.

## Q3. MCP로 PR 머지하기, 자동 머지 켜기 (`merge_pull_request`, `enable_pull_request_auto_merge`)
- a (추천): `gh pr merge`처럼 설정과 상관없이 막는다. `git.autoMerge`가 켜져 있어도 머지는 실행기만 한다.
- b: `git.needPR`이 false면 통과시킨다.

## Q4. 사람만 할 저장소 동작의 범위
지금은 만들기, 공개 범위 바꾸기, 지우기를 막는다. 앞의 작업에서 포크는 이 프로젝트의 코드를 올리지 않는다는 까닭으로 통과시켰다.
- a (추천): 다른 주인에게 넘기기(`gh api …/transfer`)와 `gh`의 별칭 만들기(`gh alias set`, `import`)를 더 막는다. 넘기기는 받은 쪽이 돌려줘야 되돌릴 수 있고, 별칭은 막는 명령을 다른 이름으로 숨긴다(git의 별칭은 이미 막음). 포크, 이름 바꾸기, 보관(archive)은 그대로 둔다: 되돌릴 수 있다.
- b: a에 더해 포크, 이름 바꾸기, 보관도 막는다.
- c: 지금 그대로 둔다.

## Q5. `scripts/pmx-auto check`의 로그인 확인
지금은 `gh auth status`다. 쓰지 않는 다른 계정이나 다른 서버의 로그인이 만료되어도 실패하므로, 쓰는 계정은 멀쩡한데 자율 작업을 시작하지 못한다. `scripts/pmx-config github`는 같은 까닭으로 `gh api user`의 답(지금 쓰는 계정과 권한)으로 본다.
- a (추천): 그 확인을 함께 쓴다. 권한(scope)이 없는 종류의 토큰이면 `workflow` 권한은 "확인하지 못함(?)"으로 보인다.
- b: 그대로 둔다.

## Q6. `scripts/pmx-init --github`
새 프로젝트를 만들면서 바로 올리는 옛 옵션이다. 비밀 값 검사도 공개·비공개 질문도 없고, 미리 만든 빈 저장소가 있어야 한다. Claude Code 안에서는 이미 거절한다. `scripts/pmx-config github`가 같은 일을 검사와 함께 한다.
- a (추천): 옵션을 없애고, 치면 `scripts/pmx-config github`를 알려 주며 아무것도 만들지 않고 끝낸다. 손으로 칠 명령을 보여 주는 것은 그대로 둔다.
- b: 그대로 둔다.

## Q7. guard의 `gh api` 규칙
저장소 규칙은 인자를 `gh`처럼 읽어(`apiCall`: 주소, 방법, 필드) 판단하지만, push·머지·보호 규칙은 명령 글에서 낱말을 찾는다. 그래서 autoPush가 false면 PR에 댓글을 다는 호출(`repos/o/r/pulls/3/comments`)과 글에 `/merge`가 든 이슈 댓글까지 막고, autoPush가 true면 `gh api -X PUT repos/o/r/contents/a -f branch=main`이 지나간다.
- a (추천): 모두 `apiCall`로 읽은 주소와 방법의 표 하나로 옮긴다. MCP와 같은 규칙(Q1~Q3)을 쓴다. 지금 막는 쓰기는 하나도 풀지 않되, 위의 댓글처럼 push도 머지도 아닌 것만 풀린다. 셸이 나중에 채우는 주소는 지금처럼 될 수 있는 곳으로 보고 판단한다.
- b: 그대로 두고 `contents`에 `main`을 적은 것만 더 막는다.
