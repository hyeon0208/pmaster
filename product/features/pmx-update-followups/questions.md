# T-035 결정 질문

맥락: 연결된 프로젝트가 pmaster 새 릴리스를 가져오는 `scripts/pmx-update`(T-018)의 뒤로 미룬 것. 코드: `scripts/lib/update/run.mjs`(프로젝트에 이미 있는 시작기), `scripts/lib/install/update.mjs`(새 릴리스의 엔진), `scripts/lib/guard.mjs`, `scripts/lib/env-files.mjs`. 설명: `docs/topics/pmx-update.md`, `docs/adr/0009`·`0011`. WEAKER로 나온 변경은 사람이 `--accept-weaker`를 더 줘야 반영된다. `.github/`는 이 자율 작업에서 바꿀 수 없다(guard). 사람 한 명이 정비하는 공개 저장소이고 지금 릴리스 태그 v1.0.0은 서명이 없다.

1. 릴리스가 약화를 스스로 적는 곳
   - A(추천): CHANGELOG.md의 그 버전 절에 `- WEAKER: <무엇이 약해지는지>` 줄. 건너뛴 버전들의 줄도 모두 보임. 스크립트 감지에 더하기만 하고 빼지 못함.
   - B: 별도 JSON 파일(버전마다 목록).
2. CI 워크플로(ci.yml·pmaster.yml) 비교 범위. YAML 라이브러리가 없어 줄 단위로 읽는다.
   - A: job·step이 빠진 것만.
   - B(추천): A에 더해, 남은 job·step에 `if:`·`continue-on-error:`가 새로 붙거나 바뀐 것, job에서 `scripts/…` 검사 호출이 빠진 것, pull_request·push 트리거가 빠진 것. 이름만 바뀐 step은 내용이 같으면 약화로 세지 않음.
3. 서명된 태그 정책. 열쇠는 정비하는 사람만 만들 수 있다.
   - A(추천): 프로젝트에 이미 설치된 릴리스의 `scripts/lib/update/allowed_signers`(ssh 공개 열쇠 목록)로 시작기가 새 릴리스 코드를 돌리기 전에 `git verify-tag`. 파일에 열쇠가 없으면 "서명 확인 안 함(등록된 열쇠 없음)"을 한 줄로 알리고 지금처럼 진행, 열쇠가 있으면 그 열쇠의 서명이 아닌 태그는 원본이 어디든 미리보기도 거절. 열쇠 목록에서 줄이 빠지는 업데이트는 WEAKER. 열쇠 만들기·등록은 사람 작업으로 남김.
   - B: 지금부터 서명 없으면 거절(모든 업데이트가 막힘).
   - C: 서명 상태만 보여 줌.
4. pmx-init 프로젝트의 .gitignore. 새 프로젝트는 `# pmaster:begin`~`# pmaster:end` 블록(스킬 줄, .pmaster/, /node_modules/, settings.local.json)을 가진다. 이미 만든 프로젝트(블록 없음)는:
   - A(추천): pmaster가 쓴 스킬 줄(`.claude/skills/*`, `!.claude/skills/<pmaster 스킬>/`, 그 주석, `.claude/settings.local.json`)만 정확히 같은 줄일 때 그 자리에서 블록으로 바꾸고 나머지 줄은 바이트 그대로. `.claude/skills/*` 줄을 프로젝트가 지웠으면 고를 것(기본 keep).
   - B: 늘 고를 것(기본 keep)으로만 보임.
   - C: 파일 끝에 블록을 덧붙임(프로젝트의 `!.claude/skills/내것/` 줄이 뒤의 `.claude/skills/*`에 다시 가려짐).
5. 기준 내용을 옛 릴리스의 자기 planner로 얻을 때, 어느 커밋의 코드를 돌려도 되나. 기록(.pmaster/installed.json)은 커밋된 파일이라 누구나 고칠 수 있다.
   - A(추천): 대상 태그의 조상 커밋일 때만 하위 프로세스로 돌리고(3의 서명이 조상까지 해시로 보증), 아니거나 옛 planner를 부를 수 없으면 지금 방식(새 코드로 계획 → 바이트 그대로).
   - B: 늘 돌림.
6. hook 명령의 경로만 바뀐 것을 WEAKER에서 빼는 조건(이벤트·matcher·나머지 인자는 같아야 함)
   - A(추천): 스크립트 파일 이름이 같고 새 경로의 파일이 업데이트 뒤 있으면 WEAKER 대신 "옮긴 hook" 알림 줄. 같은 자리에서 내용이 바뀐 검사 파일도 지금 ⚠ 알림뿐이라 위험이 같음.
   - B: 두 파일의 내용이 바이트까지 같을 때만(상대 import가 바뀌면 오탐이 남음).
7. 실제 verify 테스트를 어디서 돌리나.
   - A(추천): scripts/test의 느린 테스트 하나(최소 구성 init 프로젝트, 네트워크 없음). 수용 기준으로도 넣어 verify마다 돎(걸리는 시간은 재서 적음).
   - B: CI 작업만(.github/를 못 바꿔 이번에는 불가).
8. CLAUDECODE 지우기와 준비 worktree의 git 명령을 guard에서 어디까지 막나. 지난 검토에서 명령 해석을 넓힐 때마다 평소 명령이 막혔다.
   - A(추천): 적힌 경우만 — `env -u`·`unset`·`export/declare`의 이름에 `$`나 백틱이 든 것, `node -e`·`python -c`·`perl -e`·`ruby -e` 코드가 CLAUDECODE를 지우는 것(글자를 이어 붙인 것 포함), 준비 worktree(`<프로젝트>-pmx-update-<버전>`) 안의 `git stash`(list·show 빼고)·`checkout`·`switch`·`restore`·`reset`·`clean`, 그 worktree의 `worktree move`와 강제 `remove`. 강제 아닌 `worktree remove`는 변경이 있으면 git이 스스로 거절하므로 허용. 나머지(스크립트 파일, 환경을 통째로 비운 spawn)는 한계로 문서에 적음.
   - B: 더 넓게.
