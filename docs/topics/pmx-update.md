---
description: Read when changing how a connected project takes a new pmaster release (/pmx-update), its record .pmaster/installed.json, or the session-start release notice.
paths:
  - scripts/pmx-update
  - scripts/lib/update/**
  - scripts/lib/install/update.mjs
  - scripts/lib/install/install.mjs
  - scripts/lib/install/adopt.mjs
  - scripts/lib/guard.mjs
---
# pmaster 새 버전 가져오기(pmx-update)

pmx-init이나 pmx-init --adopt로 연결한 프로젝트가 pmaster 새 릴리스(태그 `v1.0.0` 이상)를 가져온다. 프로젝트의 `scripts/pmx-update`는 얇은 시작기이고, 실제 일은 내려받은 **새 버전의** `scripts/lib/install/update.mjs`가 한다(새 버전만 바뀐 파일 배치·설정 이름을 안다). 기본은 미리보기만, 반영은 미리보기가 준 지문을 단 `--yes <지문>`. 왜: `docs/adr/0009-update-record.md`, `docs/adr/0011-update-applied-in-persons-terminal.md`(0010을 대체).

## 흐름

```mermaid
flowchart TD
  P["/pmx-update 또는 scripts/pmx-update"] --> R{"자율 작업(PMX_AUTO_RUN·살아 있는 실행 기록)? --yes인데 Claude Code 안(CLAUDECODE)?"}
  R -->|예| X[거절, 아무것도 안 바꿈]
  R -->|아니오| C["원본을 임시 폴더에 clone (--source, 아니면 공식 저장소. 기록의 원본이 공식이 아니면 --source로 직접 적어야 함), 태그 고름"]
  C --> SG{"프로젝트의 allowed_signers에 열쇠가 있는데 태그가 그 열쇠의 서명이 아님?"}
  SG -->|예| X
  SG -->|"아니오(열쇠 없으면 not checked 알림)"| E["새 버전의 install/update.mjs --project"]
  E --> U{기록의 버전 >= 대상?}
  U -->|예| OK[최신입니다]
  U -->|아니오| PL["계획: 파일마다 같음·바꿈·추가·지움·고를 것, 블록, 설정 합치기, 약해지는 변경, 지문"]
  PL --> PV[미리보기 출력]
  PV -->|--yes 없음| END[끝]
  PV -->|"--yes 지문 (사람 터미널에서)"| CK{지문 같음, 기록 없으면 --base, WEAKER면 --accept-weaker, 깨끗한 작업 트리, git.mergeInto 브랜치에 있음}
  CK -->|아니오| X
  CK -->|예| B["옆 worktree에 새 브랜치 chore/pmx-update-버전(지금 HEAD = mergeInto에서), 쓰기, 기록, git add -f. 사람의 checkout은 그대로"]
  B --> V["그 worktree에서 worktree-deps, scripts/verify"]
  V -->|VERIFIED| CM["autoCommit이면 커밋, push·PR·머지 명령 안내"]
  V -->|실패| NM["합치지 말 것, 이유, 되돌리기 명령 (exit 1)"]
```

## 파일 종류

| 종류 | 무엇 | 업데이트 |
|---|---|---|
| pmaster 파일 | `install.mjs`의 `OWNED`: scripts/, .githooks/, 프로젝트의 pmaster 스킬, judge, settings.json, workflow.schema.json, SKILLS.md, CI 파일, CODEOWNERS, docs/configuration·how-it-works·documents, docs/wiki·topics·adr의 README, docs/experts, `.github/`의 PR·이슈·릴리즈 템플릿(프로젝트가 고른 언어. 프로젝트에 자기 것이 있으면 그 종류는 넣지 않음, `ownTemplates`), product/README·AGENTS·CLAUDE, frontend/design 규칙, .editorconfig, THIRD_PARTY_NOTICES, init 프로젝트의 루트 package.json·lock·AGENTS.md·CLAUDE.md | 지금 파일의 지문이 기록과 같으면 바꿈·지움, 없으면 추가, 다르면 고를 것(기본 keep) |
| 블록 | adopt 프로젝트의 AGENTS.md·CLAUDE.md·.gitignore·THIRD_PARTY_NOTICES, init 프로젝트의 .gitignore(스킬 줄, settings.local.json, `/docs/raw/`)의 `pmaster:begin~end` | 블록 지문이 기록과 같으면 블록 안만 바꿈, 다르면 고를 것 |
| 설정 | `workflow.config.json` | 값은 그대로, 없는 항목은 새 버전 기본값, 예전 git 키(`branchStrategy` 등)는 같은 동작의 `git` 블록 |
| 프로젝트 것 | product/, PLAN.md, TASKS.md, README, docs/wiki/index.md(pmaster 표시가 있으면 다시 만듦), 프로젝트의 위키 페이지·topics·adr, docs/reference-code, 앱 코드, init 프로젝트의 .gitignore에서 블록 밖, .nvmrc, 답변 파일 | 손대지 않음 |

고를 것은 `--diff <경로>`로 두 쪽(지금 프로젝트 것과 새 버전)을 본다. 고를 것: `changed`(양쪽이 고침: keep·new·merge), `own`(pmaster가 새로 넣는 자리에 프로젝트 파일), `gone`(프로젝트가 지웠고 pmaster가 바꿈), `removed`(프로젝트가 고쳤고 pmaster가 지움). merge는 기준 버전 내용(아래, 지문이 기록과 같을 때만)으로 `git merge-file`, 충돌이면 keep. package.json을 keep하면 package-lock.json도 그대로.

init 프로젝트의 .gitignore(`docs/adr/0013-gitignore-block-in-init-projects.md`): 블록이 생기기 전에 만든 프로젝트는 pmaster가 쓴 줄(`.claude/skills/*`, `!.claude/skills/<pmaster 스킬>/`, 그 주석, `.claude/settings.local.json`)와 `/docs/raw/`만 빼고 `.claude/skills/*`가 있던 자리에 블록을 둔다. 다른 줄은 순서까지 그대로다. `.claude/skills/*` 줄이 없으면 고를 것(기본 keep, new는 파일 끝에 블록).

두 블록의 `/docs/raw/`(위키로 정리한 문서의 원본, `docs/adr/0031-raw-documents-stay-out-of-git.md`)는 프로젝트가 이미 `docs/raw/`의 파일을 git에 올렸고 그 규칙이 없으면 넣지 않고 미리보기 `Notes`에 알린다(`ownRaw`). 규칙이 이미 있으면 빼지 않는다. `ownDocs` 프로젝트에는 넣지 않는다.

기준 내용(`plannedAt`, `old-plan.mjs`, `docs/adr/0014-old-release-plans-itself.md`): merge와 기록 없는 프로젝트의 기준은 옛 릴리스의 자기 planner가 하위 프로세스에서 낸다. `install/update.mjs --dump-plan <파일> --project <경로>`가 버전 번호가 있는 JSON(`PLAN_VERSION`)을 쓰고, 그것이 없는 v1.0.0의 init은 `planFiles`를 부른다. 그 커밋이 릴리스 태그이고 대상의 조상일 때만 돌린다(기록의 `commit`은 누구나 고칠 수 있음). 안 되면(adopt v1.0.0, 오류, 60초 초과, 모르는 버전) 새 버전 코드로 계획하고, 그것도 안 되면 옛 파일을 바이트 그대로 쓴다. 미리보기의 `Base files:` 줄이 어느 쪽인지 보인다.

기록(`.pmaster/installed.json`): `version`(그 커밋까지의 가장 새 릴리스 태그), `commit`, `source`(https만; 로컬 `--source`는 적지 않고 앞의 값을 둠), `files`(pmaster 파일마다 `sha256:<지문>`), `blocks`(블록마다 `sha256:<지문>`, 시작 표시부터 끝 표시까지), adopt 프로젝트는 `install`(adopt가 정한 `appPackage`·`ownDocs`와 프로젝트 파일에 맡긴 `skipped` 경로 — 업데이트도 같은 집합을 계획하고 `skipped`는 더하지 않음). 머리말 `sha256:`은 지문이 비밀값 검사에 걸리지 않게 하며(`docs/adr/0029-record-hashes-named-sha256.md`), `readRecord`가 떼고 읽는다. v2.0.0까지의 기록에는 없고 그대로 읽는다. 원본은 사용자 이름·토큰·질의를 뺀 https 주소이고, 공식 저장소의 어떤 표기(`.git` 없음, 대소문자)도 공식 주소로 적는다. 업데이트 뒤 기록에는 keep한 파일도 새 버전의 지문을 적는다(다음에도 프로젝트가 고친 파일로 보임). `.pmaster/`는 무시 목록에 그대로 두고 `git add -f`로 넣는다.

## 안전장치

- 서명된 태그(`update/signature.mjs`, `docs/adr/0012-release-tags-signed-by-registered-key.md`): 시작기가 새 릴리스의 코드를 돌리기 전에, 프로젝트에 이미 있는 `scripts/lib/update/allowed_signers`(ssh 공개 열쇠)로 태그를 확인한다. 열쇠가 있으면 그 열쇠의 ssh 서명이고 태그 안 이름이 같아야 하며, 아니거나 확인할 수 없으면 미리보기도 거절한다(원본이 어디든). 열쇠가 없으면 `signature: not checked`만 보인다. v2.0.0부터 쓰는 열쇠와 예비 열쇠가 들어 있다(아래 "서명 열쇠").
- 약해지는 변경(`--accept-weaker`가 더 필요): 릴리스가 CHANGELOG에 적은 `- WEAKER: <글>`(기준 뒤부터 대상까지의 모든 절과 `Unreleased`, 자르지 않음), 보호 파일 삭제, `.claude/settings.json`의 hook(이벤트·matcher·명령 묶음) 빠짐 — matcher를 좁히거나 다른 이벤트로 옮겨도, `.github/CODEOWNERS` 줄 빠짐, `allowed_signers` 줄이 빠지거나 더해짐, CI 워크플로(`ci-changes.mjs`)의 머리말·job 머리·step 본문이 같은 순서로 그대로 남지 않음(빼고 보는 것: 주석, step 이름, action 버전)과 자기 `permissions`를 가진 새 job, 프로젝트에 루트·docs/ CODEOWNERS가 있는데 `.github/CODEOWNERS`를 더하기(GitHub가 그것을 먼저 읽음), 프로젝트가 고친 검사 장치(⚠) 파일을 새 버전으로 바꾸기. 미리보기 맨 위.
- 알림만: 바뀌는 검사 장치(⚠) 파일 수, 공식 저장소가 아닌 원본, 옮긴 hook(`Moved hooks`: 이벤트·matcher·스크립트 이름이 같고 새 자리가 이 릴리스의 ⚠ 파일), 더해진 CI step·job, 대상 버전의 CHANGELOG 절이 없음(약화를 적지 않았다는 뜻이지 안전하다는 뜻이 아님).
- 반영하는 사람: `--yes`는 업데이트 스크립트(`update/run.mjs`, 엔진 `install/update.mjs`도)가 Claude Code 안(CLAUDECODE가 있음)에서 거절한다. 사람이 Claude Code 밖 터미널에서 실행한다(창의 `! …`도 Claude Code 안이라 거절됨). AI가 CLAUDECODE를 지우는 흔한 명령은 guard가 막는다(`env-files.mjs`, 첫 겹: `env -u $X`처럼 변수로 만든 이름과 CLAUDECODE를 지우는 `node -e`·`python -c`·`perl -e`·`ruby -e`도 막음). 미리보기는 AI도 돌린다. guard는 pmx-update 명령 글을 따로 해석하지 않는다 — 2026-12-17 검토 3회 동안 명령 해석을 넓힐수록 평소 명령(`$?`)을 막거나 `cd` 우회 같은 구멍이 남았다.
- 준비 worktree: `<프로젝트>-pmx-update-<버전>`의 보호 경로는 자율 작업이 아닐 때도 guard가 이 checkout의 보호 경로처럼 다룬다(`contextFor`의 `others`). 사람이 커밋하기 전에 AI가 그곳의 안전장치 파일을 Edit·Write·cp 등으로 바꾸지 못한다. 그곳을 향한 git은 읽기(status·diff·log·show·`stash list` 등)와 add·commit·push·refspec 없는 fetch만 되고(`stagingOpen`), 나머지(stash·checkout·reset·clean·rebase …)와 밖에서 부른 `git worktree move`·강제 `remove`는 사람이 한다. 이름이 정확히 `-pmx-update-v1.2.3` 모양인 worktree만이다. 다른 worktree(scratch 복사본, 병렬 작업 폴더)는 자율 작업에서만 지킨다.
- 원본: 기록은 커밋된 파일이라 누구나 고칠 수 있다. 기록의 원본이 공식 저장소가 아니면 명령줄 `--source`로 직접 적어야 받고, 세션 시작 알림은 공식 저장소에만 묻는다.
- 예전 답변 파일(`branchStrategy` 등, git 모드 전)은 프로젝트의 `git` 블록, 없으면 예전 키와 같은 동작의 git 모드로 읽는다(파일은 그대로).
- `docs/wiki/index.md`는 프로젝트의 문서로 만드는 파일이다. v2.0.0까지 쓰던 자리 `docs/INDEX.md`의 목차는 pmaster 표시가 있을 때만 지운다(`docs/adr/0030-wiki-by-kind-of-page.md`). 그 파일이 git에 없으면 지우지 않고, 합친 뒤 `npm run docs:index`로 지우라고 `Notes`가 말한다. `README.md`나 `PLAN.md`가 옛 자리를 적고 있으면 미리보기 `Notes`가 말한다(프로젝트 파일이라 고치지 않음). 없으면 만들어 더하고, pmaster 표시가 있는 것은 파일과 설정을 다 쓴 준비 worktree에서 그곳의 `docs-index.mjs`로 다시 만든다(문서 검사가 글자까지 비교하므로 새 버전의 형식에 맞춤). 표시가 없는 프로젝트의 목차는 손대지 않는다. adopt가 프로젝트 자체 문서를 검사 밖에 둔 곳(`ownDocs`)에는 더하지 않는다. 프로젝트가 자기가 고친 옛 `docs-index.mjs`를 keep하면 그 도구가 옛 자리에 쓰고 검사하므로, 새 자리의 목차를 빼고 옛 자리에 하나만 둔다.
- 문서 검사를 켠 프로젝트에 pmaster 표시가 없는 `docs/wiki/`(대소문자 무관)가 있으면(폴더와 숨은 파일만 든 진짜 폴더는 빼고. 파일, 링크, 서브모듈은 프로젝트 것으로 봄) 미리보기에서 거절한다(`ownWiki`). 그대로 두면 프로젝트의 문서가 위키 페이지로 검사되어 CI가 실패한다. 폴더 이름을 바꾸고 커밋한 뒤 다시 한다. 문서 검사를 끈 프로젝트(`ownDocs`)는 그대로 업데이트한다.
- 반영 위치: 미리보기·반영은 `git.mergeInto` 브랜치에서만 한다(다른 브랜치면 거절 — 그 브랜치의 합치지 않은 일이 업데이트 브랜치에 섞이지 않게). 반영은 프로젝트 옆 worktree(`<프로젝트>-pmx-update-<버전>`)의 새 브랜치에 쓰고 그곳에서 verify를 돌린다. 사람의 checkout과 그 안에서 도는 Claude Code 세션의 hook·guard는 사람이 합칠 때까지 옛 버전 그대로다. 되돌리기는 `git worktree remove --force <worktree> && git branch -D <브랜치>`.
- 의존성 설치: verify 앞의 `scripts/worktree-deps`는 30분에 스스로 끊는다(T-077, `docs/wiki/architecture/autonomous-sessions.md`의 "의존성 설치"). 실패하거나 끊기면 그 출력과 함께 알리고 verify로 간다. 빠진 것은 verify가 정한다.
- 기록 없는 프로젝트: 태그마다 scripts/·.githooks/·.claude/skills/의 추적 파일이 같은 수를 세어 가장 많은 태그(같으면 새 것)를 보이고, 절반 미만이면 모름. `--base <태그>`를 줘야 반영. 기록이 없으면 프로젝트에 없는 파일은 지운 것이 아니라 추가로 본다. 옛 릴리스도 새 버전 코드도 옛 트리를 계획할 수 없으면(v1.0.0 adopt) 옛 파일을 바이트 그대로 기준으로 쓰고 블록은 기준 없음(고를 것)으로 둔다. 실제 v1.0.0으로 만든 init·adopt 프로젝트에서 반영과 verify VERIFIED를 확인했다(2026-12-17).

## 서명 열쇠 (사람)

서명 확인은 열쇠가 든 릴리스를 설치한 **다음** 업데이트부터 듣는다. 그래서 pmx-update가 든 첫 릴리스를 태그하기 전에 등록한다.

1. 열쇠 둘(쓰는 것, 예비)을 만든다: `ssh-keygen -t ed25519 -C pmaster-release -f <저장소 밖 경로>`. 비밀 열쇠는 저장소에 넣지 않는다.
2. 두 공개 열쇠를 `scripts/lib/update/allowed_signers`에 한 줄씩 더한다: `release@pmaster ssh-ed25519 AAAA…`.
3. 릴리스는 `git -c gpg.format=ssh -c user.signingkey=<비밀 열쇠> tag -s <버전> -m <버전>`으로 태그한다. 확인: `git -c gpg.ssh.allowedSignersFile=scripts/lib/update/allowed_signers verify-tag <버전>`.
4. 열쇠를 바꿀 때는 새 열쇠를 더한 릴리스를 옛 열쇠로 서명해 먼저 낸다. 등록된 열쇠를 모두 잃으면, 그 열쇠만 가진 프로젝트는 새로 받은 pmaster 클론에서 `scripts/pmx-update --project <경로>`로만 업데이트할 수 있다(클론의 목록으로 확인).

## 세션 시작 알림

기록이 있는 프로젝트에서만 SessionStart hook(`skills-hook.mjs` → `update/notice.mjs`)이 하루 한 번까지 기록의 원본에 `git ls-remote --tags`(https만, 3초, 묻기 없음)를 하고 `.pmaster/state/update-check.json`에 남긴다. 새 릴리스가 있으면 docsLanguage로 한 줄. 실패하면 아무것도 안 보인다.

## 알려진 한계

- 머리말 없는 옛 기록이 이력에 있는 프로젝트는 이력 전체를 보는 비밀값 검사(CI에 비교할 앞 커밋이 없을 때)에 걸린다. 새 커밋만 보는 PR과 push의 검사는 그 커밋이 옛 꼴의 줄을 다시 더할 때만 걸린다(새 꼴로 온 업데이트의 revert, 옛 버전으로 만든 연결 브랜치).
- 준비 worktree의 git 규칙은 `GIT_DIR=`·`GIT_WORK_TREE=`를 앞에 붙인 명령과 스크립트 파일 안의 git을 보지 못한다(이 checkout과 같은 빈틈).
- guard는 글자를 이어 붙여 만든 CLAUDECODE, 스크립트 파일, 환경을 통째로 비우고 띄우는 코드를 보지 못한다.
- CLAUDECODE 확인은 스크립트가 하는 첫 겹이다. AI가 Claude Code 밖에서 도는 다른 프로그램을 통해 스크립트를 부르면(예: 스스로 띄운 다른 터미널) 지나갈 수 있다. 반영은 옆 worktree의 새 브랜치에만 되고 사람의 checkout·세션은 바뀌지 않으며 합치기는 사람·CI가 한다.
- 대부분의 테스트 릴리스는 scripts/verify를 짧은 대역 스크립트로 바꾼다. 실제 verify는 `scripts/test/pmx-update-real.test.mjs` 하나가 최소 구성 init 프로젝트로 돌린다(약 6초, gitleaks 필요).
- 약해지는 변경은 바이트로 알 수 있는 것과 릴리스가 스스로 적은 것만 잡는다. 적지 않은 검사 코드 안의 완화는 ⚠ 파일 목록으로만 알린다.
- CI 비교는 YAML 파서 없이 줄로 읽는다. 뜻이 같아도 기존 step의 글이 바뀌면 약화로 나온다(도구 버전 올리기 포함). 기존 job에 더해진 step이 뒤의 검사를 무력하게 할 수 있어 이름을 알림으로 보인다.
- 기록 없는 adopt 프로젝트는 adopt가 넘긴 파일(`skipped`)을 모른다. 루트·docs/ CODEOWNERS는 따로 보고, 나머지는 고를 것(기본 keep)으로 보인다.
- 기준을 새 버전 코드로 계획한 때(`Base files: … this release's code`)는 옛 버전이 실제로 넣은 것과 다를 수 있다(그래서 사람이 `--base`로 확인).
