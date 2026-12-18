# pmx-update-followups intent

## 한 장 요약
- 무엇·누구: 연결된 프로젝트에서 `/pmx-update`로 새 pmaster 릴리스를 가져오는 사람이, 약해지는 변경을 빠짐없이 보고(릴리스가 스스로 적은 것·CI 단계), 틀린 경고는 덜 보고(옮긴 hook), 서명된 릴리스만 받을 수 있고, 새 스킬이 무시 목록에 걸리지 않고, 옛 릴리스가 실제로 넣은 내용과 견준 결과를 본다. T-018에서 미룬 ①②③④⑤⑦⑧⑩.
- 성공 기준: `acceptance.json` 8개
- 결정표:

  | 항목 | 결정 | 근거 |
  |---|---|---|
  | ① 약화를 적는 곳 | CHANGELOG 그 버전 절(과 `Unreleased`)의 `- WEAKER: …` 줄, 감지에 더하기만. 절이 없으면 알림 | 검토자 셋 모두, 이미 읽는 한 곳 |
  | ② CI 비교 | 머리말·job 머리·step 본문이 그대로 남아 있지 않으면 약화(step 이름·action 버전·주석은 빼고) | 항목별 규칙은 `set -o pipefail` 삭제·permissions 확대 같은 구멍이 남음 |
  | ③ 서명 | 설치된 릴리스의 `allowed_signers`로 시작기가 확인, 열쇠 없으면 알림만, 있으면 거절 | 지금 태그는 서명이 없어 바로 요구하면 모두 막힘 |
  | ④ .gitignore | 새 프로젝트는 스킬 블록, 옛 프로젝트는 pmaster가 쓴 줄만 그 자리에서 블록으로 | 프로젝트의 줄(특히 .env)은 그대로 |
  | ⑤ 기준 내용 | 대상 태그의 조상인 릴리스 태그면 옛 릴리스의 `--dump-plan`(v1.0.0 init은 `planFiles`)을 하위 프로세스로, 안 되면 지금 방식 | 새 코드로 옛 트리를 계획하면 변환이 달라짐 |
  | ⑦ 옮긴 hook | 파일 이름이 같고 새 자리가 이 릴리스의 ⚠ 보호 파일이면 알림 | 같은 자리에서 내용이 바뀌는 것과 같은 위험 |
  | ⑧ 실제 verify | 느린 테스트 하나 | `.github/`는 자율 작업이 바꿀 수 없음 |
  | ⑩ guard | CLAUDECODE는 적힌 경우만, 준비 worktree의 git은 읽기·add·commit·push·fetch만 | 넓히면 평소 명령이 막힘; 준비 worktree는 잠깐 쓰는 곳이라 허용 목록이 빠뜨림이 없음 |
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: ③ 서명 열쇠 등록(사람 몫), ④ init 프로젝트의 .gitignore를 블록으로 다룸

## 무엇

1. **릴리스가 적는 약화(①)**: 기준 버전 뒤부터 대상 버전까지의 CHANGELOG 절(제목 뒤 날짜가 있어도)과 `## Unreleased` 절에서 `- WEAKER: <글>` 줄을 자르지 않고 모두 미리보기 WEAKER에 보이고 `--accept-weaker`를 요구한다. 지문에 들어간다. 감지한 것을 빼는 줄은 없다. 대상 버전 절이 없으면 "이 릴리스는 검사를 약하게 하는지 적지 않았다"는 알림 한 줄(안전하다는 뜻이 아님).
2. **CI 워크플로(②)**: `.github/workflows/ci.yml`·`pmaster.yml`이 바뀔 때, 지금 프로젝트 파일의 머리말(`on`·`permissions`·`env`), job 머리(`runs-on`·`if`·`permissions` …), step 본문이 새 파일의 같은 job에 같은 순서로 그대로 있지 않으면 WEAKER. step은 본문으로 짝짓고, 빼고 보는 것은 주석·빈 줄·step 이름·`uses:`의 `@버전`뿐이다(action 소유자가 바뀌면 다름). 자기 `permissions`를 가진 새 job도 WEAKER. 기존 job에 더해진 step과 새 job은 알림. 줄 단위로 읽고, job을 읽지 못하면 빠진 것으로 본다. 대가: CI step을 고친 릴리스는 `--accept-weaker`가 필요하다.
3. **서명된 태그(③)**: 시작기(`update/run.mjs`)가 새 릴리스의 코드를 돌리기 전에, 자기 옆 `allowed_signers`(ssh 공개 열쇠 목록)에 열쇠가 있으면 `refs/tags/<태그>`의 ssh 서명과 태그 안의 이름을 확인하고 아니면 미리보기도 거절한다(원본이 어디든). 확인할 수 없으면(ssh-keygen 없음, 목록이 깨짐) 거절. 사용자의 git 서명 설정은 쓰지 않는다(`gpg.ssh.program`도 명령줄로 정함). 열쇠가 없으면 `signature: not checked` 한 줄. 확인한 태그의 커밋을 꺼내 쓴다. 열쇠 목록의 줄이 빠지거나 더해지면 WEAKER. 거절 문구는 열쇠를 잃었거나 포크일 때의 길(새 pmaster 클론에서 `--project`)을 적는다.
4. **.gitignore 블록(④)**: pmx-init의 `.gitignore`는 스킬 줄이 `# pmaster:begin`~`# pmaster:end` 블록이고 기록의 `blocks`에 지문이 남는다. 업데이트는 블록 안만 바꾼다. 블록이 없는 기존 init 프로젝트는 `.claude/skills/*`, `!.claude/skills/<pmaster 스킬>/`, 그 주석, `.claude/settings.local.json` 줄만 빼고 블록을 `.claude/skills/*`가 있던 자리에 둔다. 다른 줄은 그대로라, 그 줄 뒤의 프로젝트 `!.claude/skills/내것/`은 계속 듣는다(앞에 있던 것은 전에도 듣지 않았음). `.claude/skills/*` 줄이 없으면 고를 것(기본 keep, new는 블록을 파일 끝에 더함).
5. **옛 planner(⑤)**: 기준 커밋이 릴리스 태그이고 대상 태그의 조상이면 그 커밋의 자기 planner를 하위 프로세스로 돌린다: 엔진의 `--dump-plan`(버전 번호가 있는 JSON), 그것이 없는 v1.0.0의 init은 `planFiles`(답변은 프로젝트의 원본을 그 릴리스의 `normalize`로 읽음). 모르는 버전·프로젝트 밖 경로·오류·60초 초과면 지금 방식(새 코드로 계획 → 바이트 그대로). 미리보기가 어느 방식인지 한 줄로 보인다. merge는 지금처럼 기록의 지문과 같을 때만.
6. **옮긴 hook(⑦)**: 이벤트·matcher·나머지 인자가 같고 스크립트 파일 이름이 같으며 새 경로가 이번 릴리스가 넣는 ⚠ 보호 파일이면 WEAKER 대신 `Moved hooks` 알림 줄.
7. **실제 verify(⑧)**: 최소 구성(backend·frontend·design·infra 없음) init 프로젝트를 두 태그 사이에서 업데이트하고 대역 없는 `scripts/verify`가 VERIFIED인지 보는 느린 테스트. 루트 package.json에 의존성이 없어 npm이 받을 것이 없고, 테스트 환경에서 CLAUDECODE·`PMX_AUTO_*`를 지운다. gitleaks가 필요하면(없으면 INCONCLUSIVE) 실패로 센다. 목표 1분 안.
8. **guard(⑩)**: `env -u`·`--unset`, `export -n`, `declare +x`의 이름에 `$`·백틱이 있거나, `node -e`·`python -c`·`perl -e`·`ruby -e` 코드가 CLAUDECODE를 지우거나 값을 넣으면 막는다(읽기, `echo`·`grep`·커밋 메시지 속 글은 막지 않음). 준비 worktree(`…-pmx-update-v1.2.3` 모양만)를 향한 git은 읽기(status·diff·log·show·stash list …, 파일에 쓰는 `--output` 빼고)와 add·commit·push·fetch(브랜치를 옮기는 refspec 빼고)만 되고 나머지는 사람에게 넘긴다. 밖에서 부른 `worktree move`·강제 `remove`도 막는다. commit·push는 기존 autoCommit·autoPush 규칙 그대로.

## 왜
T-018 검토 4회에서 나온 것 중 목표를 채우는 데 꼭 필요하지 않아 미뤘다. 지금은 CI 단계가 빠진 릴리스가 경고 없이 들어오고, 옛 릴리스 기준이 틀려 안 고친 파일이 고를 것으로 나오고, init 프로젝트의 새 스킬이 무시된다.

## 범위 밖
- 서명 열쇠 만들기·등록과 서명된 태그로 릴리스하기(사람), `.github/`에 CI 작업 더하기(사람)
- guard가 셸 글을 더 깊이 해석하기: 글자를 이어 붙인 이름, 스크립트 파일, 환경을 비운 spawn
- `GIT_DIR=`·`GIT_WORK_TREE=`를 앞에 붙인 git(이 checkout과 같은 빈틈)
- adopt 프로젝트의 v1.0.0 planner 부르기(그때는 planner가 프로젝트의 지금 파일을 보고 거절해 부를 수 없음, 지금 방식으로)

## 용어
- 준비 worktree: 업데이트 결과가 사람이 합치기 전까지 놓이는 `<프로젝트>-pmx-update-<버전>` 폴더

## 결정
- 2026-12-18 질문과 선택지는 `questions.md`, 검토자 셋(사용자·기술·위험)의 의견은 모두 추천안 찬성에 조건을 더함. 받아들인 조건: WEAKER 줄은 자르지 않고 따로 읽음, 검사 호출은 줄 전체 비교, ssh 서명만·태그 안 이름 대조·확인한 커밋을 꺼냄, 열쇠 추가도 WEAKER, 새 hook 자리는 ⚠ 보호 파일, `export "$k=$v"`는 막지 않음, 테스트는 자체 열쇠.
- 받아들이지 않은 조건: 이어 붙인 글자 해석(기술 의견이 반대), 옛 planner에 프로젝트 사본 주기(대상 릴리스 코드가 이미 프로젝트에서 돌므로 신뢰가 같음. 시간 제한만 둠).
- 2026-12-18 계획 검토(bugs-1) 뒤 `questions-2.md`를 다시 물음: CI 비교는 항목별 규칙 대신 본문 같음, 옛 planner는 내부 함수 대신 `--dump-plan`, 준비 worktree는 허용 목록, 한 작업으로 하되 커밋은 서명·guard·나머지로 나눔, CHANGELOG 절이 없으면 알림. 열쇠 등록은 다음 릴리스 태그 전에 끝낼 사람 작업으로 TASKS.md에.

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- init 블록의 내용 (추정): 스킬 줄과 `.claude/settings.local.json`만. `/node_modules/`·`.pmaster/`는 지금 자리에 둔다. 무시 결과가 스킬 폴더 말고는 바뀌지 않게.
- 서명 확인은 원본이 어디든 같음 (추정): 열쇠 목록은 설치된 릴리스의 것이라 포크는 자기 열쇠를 넣는다.
- 열쇠 파일 이름은 `scripts/lib/update/allowed_signers` (추정): git의 `gpg.ssh.allowedSignersFile` 형식 그대로, 주석만 있는 파일로 시작.

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
- 서명 정책: 선택지 <A 열쇠가 있으면 요구 / B 지금부터 요구 / C 보이기만>, 고른 것 A, 이유 지금 태그가 서명이 없고 열쇠는 사람만 만듦, 바꿀 때 비용 열쇠를 잃으면 그 열쇠를 가진 프로젝트는 새 pmaster 클론에서 업데이트해야 함(예비 열쇠 권장), 확인 자율 작업 2026-12-18(사람 확인 아님)
- `--dump-plan` 출력 모양: 선택지 <A 내부 함수 부르기 / B 버전 있는 JSON 명령>, 고른 것 B, 이유 내부 함수를 바꿔도 안 깨짐, 바꿀 때 비용 새 버전 번호를 더하고 모르는 버전은 지금 방식으로 떨어짐, 확인 자율 작업 2026-12-18(사람 확인 아님)
- init 프로젝트 .gitignore를 블록으로: 선택지 <A pmaster 줄만 제자리 교체 / B 늘 고를 것 / C 끝에 덧붙임>, 고른 것 A, 이유 새 스킬이 따라가고 프로젝트 줄은 그대로, 바꿀 때 비용 블록 표시 줄을 지우면 끝, 확인 자율 작업 2026-12-18(사람 확인 아님)
