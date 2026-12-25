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
- 2026-12-26 fix: `sessionEnv`가 맨 나중에 git 로그인을 빼는 값을 넣음. 고정 검사의 환경도 같은 함수로 만듦. 순서를 거꾸로 바꾸면 `whole-run`이 검토자 단계에서 실패하는 것을 확인함
- 2026-12-26 decision: 0020과 0033은 고치지 않고 새 결정 기록 0041에 바뀐 말을 적음 — 받아들인 기록은 고치지 않는 것이 규칙임(intent에는 두 기록을 고친다고 적었음) (by 자율 작업)
- 2026-12-26 verify: 완료 기준 5개, 관련 테스트 파일 39개(622개)를 보통 환경과 세션 환경에서, git을 쓰는 다른 테스트 파일 8개를 세션 환경에서 돌림. 실패한 3개는 이 변경과 상관없음: pre-push 2개는 이 세션의 `PMX_AUTO_RUN` 때문이고(빼면 통과), `main-ci-by-name` 1개는 컴퓨터가 바쁠 때만 실패함(그 파일만 돌리면 26개 모두 통과). `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-26 확인 못 함: Linux에서 새 테스트(macOS에서만 돌림, CI가 Linux에서 돌림)
- 2026-12-26 확인 못 함: 실제 macOS 키체인, Windows의 로그인 도우미, git-lfs, 실제 밤샘 실행(임시 서버와 가짜 `ssh`·`gh`·`claude`로만 확인)
- 2026-12-26 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-26 self-correct: nothing due
- 2026-12-26 확인: 실행기에서 origin을 부르는 git 명령을 모두 읽음. 모두 실행기의 로그인(`originEnv`)으로 돌고, `sessionEnv`로 도는 것은 이 컴퓨터의 폴더만 씀. 리더에게 주는 글과 스킬에는 `git fetch`를 하라는 말이 없음(guard의 안내 한 곳은 T-167)
- 2026-12-26 확인: 문서를 고친 뒤 TASKS.md, CHANGELOG.md, `docs/`를 읽는 테스트 파일 42개(554개)를 다시 돌려 모두 통과
- 2026-12-26 확인 못 함: 실제 `claude`가 이 환경에서 도는 것(플러그인을 git으로 받는 것 포함), 가짜 `claude`로만 확인
- 2026-12-26 note: 새 작업 번호는 함께 도는 다른 브랜치와 겹쳐 T-164~T-167로 정함
- 2026-12-26 note: main(#152, T-088) 위로 rebase함. `TASKS.md`만 충돌했고 main의 T-088과 T-161은 그대로, 이 작업의 줄은 T-164~T-167로 남김. 완료 기준은 바뀌지 않음
- 2026-12-26 확인: rebase 뒤 완료 기준 5개와 관련 테스트 435개(자율 작업, 함께 쓰는 git, 위키, 문서 검사, pre-push. `PMX_AUTO_*` 변수는 빼고 돌림) 통과. `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음
- 2026-12-26 note: main(#150, T-096) 위로 다시 rebase함. `CHANGELOG.md`만 충돌했고 두 항목을 모두 남김. 완료 기준은 바뀌지 않음. main에는 T-161이 두 줄 있음(T-088과 T-096에서 남긴 것, 이 작업의 것이 아니라 고치지 않음)
- 2026-12-26 확인: rebase 뒤 완료 기준 5개와 관련 테스트 파일 27개(449개, `PMX_AUTO_*` 변수는 빼고 돌림) 통과. `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음
