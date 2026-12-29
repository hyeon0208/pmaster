# github-tools-follow-git 진행 기록

GitHub 도구(MCP, `gh`, `gh api`)도 push와 PR 설정을 따르게 한다.

- 2026-12-29 task: T-233
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 risky: AI가 올리고 머지하는 것을 막는 guard를 고침
- 2026-12-29 size: 작지 않음 — 막는 장치(guard)를 고침
- 2026-12-29 확인: 이 컴퓨터에 남은 이전 세션에서 GitHub MCP 도구를 부른 것은 0번, `gh`가 든 서로 다른 명령은 1,054개. MCP 도구의 이름과 인자는 공식 서버의 문서(Context7 `/github/github-mcp-server`)에서 확인함
- 2026-12-29 decision: 파일을 바로 올리거나 지우는 도구는 설정과 상관없이 막음 — 비밀 값 검사를 지나지 않고, autoPush가 true면 `git push`가 열려 있음. 독립 의견 셋이 같음 (by 자율 작업)
- 2026-12-29 decision: 브랜치 만들기와 PR 열기는 `git.autoPush`를 따르고 머지는 늘 막음 — 독립 의견 셋이 같음 (by 자율 작업)
- 2026-12-29 decision: PR 브랜치 맞추기처럼 어느 브랜치에 쓰는지 모르는 것은 늘 막고 `git push`를 알림 — 독립 의견은 둘이 `git.autoPush`를 따르자고 했으나 기획 검토자 둘이 `dev`에 쓸 수 있다고 짚음. AGENTS.md의 규칙이 먼저임 (by 자율 작업)
- 2026-12-29 decision: 넘기기와 `gh` 별칭 만들기만 더 막고 포크, 이름 바꾸기, 보관은 통과 — 독립 의견 셋이 같음 (by 자율 작업)
- 2026-12-29 decision: `scripts/pmx-auto check`는 지금 쓰는 계정만 봄 — 독립 의견 셋이 같음 (by 자율 작업)
- 2026-12-29 decision: `scripts/pmx-init --github`를 없앰 — 비밀 값 검사도 질문도 없이 올리는 길. 독립 의견 셋이 같음 (by 자율 작업)
- 2026-12-29 decision: guard의 `gh api` 규칙을 주소, 방법, 필드의 표로 옮김 — 독립 의견 셋이 같음. 조건은 막던 쓰기가 풀리지 않는 것 (by 자율 작업)
- 2026-12-29 decision: 파일로 넘긴 GraphQL은 막지 않고 한계로 둠 — 읽는 질문도 파일로 넘김. 의견 하나는 막자고 함 (by 자율 작업)
- 2026-12-29 decision: gist는 늘 막고 릴리즈 파일은 범위 밖 — gist는 비밀 값 검사 없이 파일을 올리는 일이 전부임. 기획 검토자의 권함 가운데 gist만 받음 (by 자율 작업)
- 2026-12-29 decision: PR 승인을 막는 규칙은 넣지 않음 — push와 PR 설정의 일이 아니고 새 정책이라 사람이 정할 것 (by 자율 작업)
- 2026-12-29 review: plan 2 reviewers, 14 findings (12 fixed)
- 2026-12-29 approved: intent and acceptance (7 items) by 자율 작업
- 2026-12-29 확인: 이전 세션의 `gh` 명령 1,054개를 옛 guard와 새 guard에 넣어 견줌(git.autoPush 두 값). 풀린 것 0, 새로 막힌 것 21이고 모두 PR 브랜치 맞추기(`gh pr update-branch`)
- 2026-12-29 decision: PR 브랜치 맞추기를 늘 막는 것은 그대로 둠 — 이전에 쓰던 명령이지만 `git merge`와 `git push`로 같은 일을 하고, 막을 때 그렇게 알려 줌 (by 자율 작업)
- 2026-12-29 decision: 로그인을 알 수 없으면 `check`에서 `workflow` 권한 줄을 내지 않음 — 까닭이 하나인데 ✗가 둘이면 할 일이 둘로 보임 (by 자율 작업)
- 2026-12-29 self-correct: `scripts/mistakes due`에 남은 것 없음
- 2026-12-29 확인 못 함: 실제 GitHub와 실제 GitHub MCP 서버로는 돌려 보지 않음(가짜 `gh`와 hook 입력으로만 확인)
- 2026-12-29 확인 못 함: en·zh 글은 원어민이 보지 않음
- 2026-12-29 review: code round 1, 8 findings (8 fixed)
- 2026-12-29 확인: 옛 guard와 새 guard를 주소, 방법, 필드, 헤더의 꼴을 조합한 `gh api` 호출 63,704개(읽기는 뺌, git.autoPush 두 값)로 견줌. 막던 쓰기 가운데 풀린 것 0
- 2026-12-29 decision: 주소의 일부만 변수이고 뒤에 다른 이름이 적힌 POST는 필드만 보고 막지 않음 — 반응 달기가 파일 올리기와 같은 이름의 필드를 씀 (by 자율 작업)
- 2026-12-29 review: code round 2, 11 findings (10 fixed)
- 2026-12-29 decision: 읽을 수 없는 쓰기를 모두 막고 통과할 것만 적는 방식으로 바꾸지 않음 — 주소를 변수에 담은 이슈, 댓글, 라벨 쓰기가 평소 일이고 기존 테스트가 통과를 요구함. 대신 옵션일 수 있는 낱말이 있는 호출은 막음 (by 자율 작업)
- 2026-12-29 decision: 셸이 채우는 옵션이 있는 `gh api`는 읽기라도 막음 — 무엇을 하는지 알 수 없고, 옵션을 적으면 통과함. 이전 세션의 명령에서 새로 막힌 것은 검토자가 guard를 시험한 5개뿐 (by 자율 작업)
- 2026-12-29 확인: 셸이 채우는 낱말, 인코딩한 글자, 옵션의 자리를 바꾼 `gh api` 쓰기 38,880개를 처음 guard, 1차 검토 뒤 guard와 견줌(git.autoPush 두 값). 풀린 것 0. 이 컴퓨터에 남은 `gh`가 든 명령 824개도 풀린 것 0
- 2026-12-29 review: code round 3, 15 findings (14 fixed)
- 2026-12-29 decision: 머지, 보호 규칙, 넘기기는 주소의 이름만으로 먼저 막고 분명한 읽기만 통과시킴 — 표를 고칠 때마다 다른 빈틈이 나와서, 늘 막을 일은 표와 읽는 법에 기대지 않게 함. 검토자의 권함을 받음 (by 자율 작업)
- 2026-12-29 decision: 따옴표 없이 변수 하나로만 적은 `gh api` 주소는 읽기라도 막고 큰따옴표를 쓰라고 알림 — 이전 세션의 명령에서 새로 막힌 것은 1개이고, 따옴표를 붙이면 통과함 (by 자율 작업)
- 2026-12-29 decision: GitHub 규칙을 guard.mjs에서 다른 파일로 옮기지 않음 — 다른 설계임. 막는 규칙의 변경과 자리 옮김이 한 PR에 섞이면 검토하기 어려움 (by 자율 작업)
- 2026-12-29 확인: 조직과 Enterprise 주소, 셸이 나누는 옵션 값을 더한 `gh api` 쓰기 17,920개를 처음 guard, 2차 검토 뒤 guard와 견줌(git.autoPush 두 값). 2차 뒤보다 풀린 것 0. 처음보다 풀린 것은 GitHub에 없는 조직 주소(조직 아래의 PR과 브랜치)뿐. 이전 명령 839개도 풀린 것 0
