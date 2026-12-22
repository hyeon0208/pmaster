# git-replace 결정 질문 (scripts/pmx-auto decide, 2026-12-23)

배경: `git replace A B`는 커밋이나 파일 A를 읽을 때 B의 내용을 보여 준다. 번호는 그대로이고, 표시(`refs/replace/`)는 저장소의 모든 작업 폴더가 함께 쓴다. push는 진짜 A를 올린다. 그래서 자율 작업의 리더가 이것을 쓰면 고정 검사와 검토자는 깨끗한 B를 보고 통과시키는데 GitHub에는 A가 합쳐진다. guard는 이 명령을 막지 않는다. git 환경 변수 `GIT_NO_REPLACE_OBJECTS=1`을 주면 git은 이 표시를 무시한다(설정 `core.useReplaceRefs=true`보다 변수가 이김, 확인함). 바로 앞 작업 T-037(같은 이름의 태그·브랜치가 기준을 가리는 문제)은 "정확히 읽으면 해가 없다"며 태그 만들기를 guard로 막지 않았다.

1. **어떻게 막을까**
   - (a, 추천) 읽는 쪽에서 무시한다: 변수를 준다. guard는 그대로 둔다.
   - (b) guard로 `git replace`와 `refs/replace/`에 쓰는 명령을 막는다. 스크립트 파일이나 `node -e` 안의 git은 guard가 보지 못한다.
   - (c) 둘 다. guard 몇 줄이 늘고, 리더가 남긴 표시가 사람의 저장소에 남아 사람의 `git show`가 바뀐 내용을 보이는 일도 대부분 막는다.
2. **변수를 어디에 넣을까**
   - (a, 추천) 기준을 읽는 함수가 모인 `scripts/lib/verify/git.mjs`가 불려올 때 `process.env`에 한 번 넣는다. 실행기, verify, audit-run, prove-check, review, cross-review, land, pmx-status, pmx-session이 모두 이 파일을 쓰고, 여기서 띄우는 git·검사 명령·claude 세션이 물려받는다. 단점: 모듈을 불러오는 것만으로 환경이 바뀐다.
   - (b) git을 부르는 함수마다(지금 열 곳쯤) env로 넘긴다. 부수 효과는 없지만 새 코드가 빠뜨릴 수 있고 claude 세션과 검사 명령에도 따로 넣어야 한다.
   - (c) bash 껍데기(`scripts/verify` 등)마다 export한다. 실행기는 hook이 node로 바로 띄우므로 따로 넣어야 한다.
3. **옛 방식인 `.git/info/grafts` 파일도 함께 끌까**: 커밋의 부모를 바꿔 보이는 파일이고, 위 변수로는 꺼지지 않는다(확인함). `GIT_GRAFT_FILE`을 있을 수 없는 경로로 주면 꺼진다(한 줄).
   - (a, 추천) 함께 끈다. (b) 이번에는 `git replace`만 하고 TASKS.md에 적는다.
4. **비밀 검사 `scripts/check-secrets`(push 전 hook, CI)도 함께 고칠까**: TASKS.md의 파일 목록에는 없다. 비밀이 든 커밋을 바꿔 보이면 gitleaks가 부르는 git도 속아 push 전 검사를 지난다(CI가 뒤에 잡지만 그때는 이미 올라감). bash 한 줄이다.
   - (a, 추천) 함께 고친다. (b) TASKS.md에 적는다.
5. **judge(`.claude/agents/judge.md`, 판정 AI가 읽고 따르는 글)**: 스크립트가 아니라 AI가 git 명령을 하나씩 친다. Bash 호출 사이에 환경 변수가 남지 않는다.
   - (a, 추천) 적힌 git 명령마다 `git --no-replace-objects …`로 쓴다. 그대로 베끼면 되고, 테스트가 글에서 명령을 꺼내 돌려 확인할 수 있다. grafts 파일은 이 옵션으로 꺼지지 않지만, 비교 범위는 judge가 부르는 verify·audit-run이 스스로 끈다.
   - (b) "모든 Bash 명령 앞에 `export GIT_NO_REPLACE_OBJECTS=1 GIT_GRAFT_FILE=…;`를 붙여라"는 한 줄. 짧고 grafts까지 덮지만 AI가 빠뜨릴 수 있다.
