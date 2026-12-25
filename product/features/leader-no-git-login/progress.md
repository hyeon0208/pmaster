# leader-no-git-login 진행 기록

T-093: 리더의 git 로그인 막기.

- 2026-12-26 task: T-093
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: 작지 않음 — 파일은 몇 개뿐이지만 로그인과 막는 코드를 다룸 (by 자율 작업)
- 2026-12-26 읽은 문서: product/PRODUCT.md, TASKS.md T-093, docs/wiki/architecture/autonomous-{sessions,runner,parallel,resume,start,merge-gate,judging,review}.md, docs/wiki/policy/autonomous-merge.md, docs/adr/0033, pmx-run·pmx-plan·pmx-review 스킬
- 2026-12-26 확인: 이 리더 세션에는 `gh` 로그인이 없고, git의 로그인 도우미(macOS 키체인) 설정과 SSH 에이전트(`SSH_AUTH_SOCK`)는 남아 있음
- 2026-12-26 확인: 임시 서버로 시험함. 도우미만 끄면 헤더·주소·`~/.netrc`의 로그인으로 올라감. 올리는 http(s) 주소까지 바꾸면 모두 거절됨. 남는 것은 push 주소를 따로 정하고 거기에 도우미가 아닌 로그인을 쓰는 경우임
- 2026-12-26 확인: 같은 환경에서 npm 11이 공개 GitHub 의존성을 설치함(`npm ci`, `github:…`, `git+ssh://git@github.com/…` 세 가지)
- 2026-12-26 확인 못 함: 실제 GitHub에 키체인이나 SSH 로그인으로 `git push --dry-run`이 되는지(guard가 리더의 push를 막고, 우회하지 않음. origin은 로그인 없이 읽혀 읽기로는 알 수 없음)
- 2026-12-26 확인: git을 이 컴퓨터의 저장소로만 제한해도 npm 11의 `npm ci`는 잠금 파일에 있는 공개 GitHub 의존성을 설치함. 새 의존성 `github:…`은 실패함
- 2026-12-26 decision: 세션의 git은 이 컴퓨터의 저장소에만 닿음 — 의견 셋 일치, 허락한 것만 되어 빠뜨린 경우가 생겨도 올라가지 않음 (by 자율 작업)
- 2026-12-26 decision: 리더만이 아니라 검토자, decide, 의존성 설치, 고정 검사도 같음 — 의견 셋 일치, 모두 브랜치의 코드를 돌림 (by 자율 작업)
- 2026-12-26 decision: 막는 값은 다른 환경 변수보다 나중에 넣음 — 기획 검토와 의견 둘이 찾음, 사람이 `GIT_…` 변수를 정해 두면 검토자와 고정 검사에서 막는 값이 지워질 수 있음 (by 자율 작업)
- 2026-12-26 decision: 재개 때 origin 주소, 홈의 git 설정, 리더가 없을 때 바뀐 설정, `.git/hooks`를 견주는 것과 운영체제의 격리는 새 작업으로 남김 — 의견 셋 일치 (by 자율 작업)
- 2026-12-26 decision: git 의존성이 있는 프로젝트를 `scripts/pmx-auto check`가 미리 알리는 것(의견 하나)은 하지 않음 — 잠금 파일에 있는 것은 설치되고, 막힌 작업의 이유가 보고서에 나옴 (by 자율 작업)
- 2026-12-26 review: plan 1 reviewers, 7 findings (6 fixed)
- 2026-12-26 approved: intent and acceptance (5 items) by 자율 작업
- 2026-12-26 red: `test: leader-no-git-login acceptance criteria` — 새 테스트 8개가 고치기 전 코드에서 모두 실패(세션이 저장된 로그인으로 임시 서버에 올림, ssh 프로그램이 불림, 도우미가 로그인을 줌, 리더의 글과 시작 화면에 말이 없음)
