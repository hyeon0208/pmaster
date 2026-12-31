---
description: 연결한 프로젝트가 pmaster 새 버전을 가져오는 법(/pmx-update): 흐름, 파일 종류마다 하는 일, 설치 기록, 기준 내용, 새 버전 알림
paths:
  - scripts/pmx-update
  - scripts/lib/update/**
  - scripts/lib/install/update.mjs
  - scripts/lib/install/old-plan.mjs
  - scripts/lib/install/install.mjs
  - scripts/lib/install/adopt.mjs
---
# pmaster 새 버전 가져오기(pmx-update)

pmx-init이나 pmx-init --adopt로 연결한 프로젝트가 pmaster 새 릴리스(태그 `v1.0.0` 이상)를 가져온다. 프로젝트의 `scripts/pmx-update`는 얇은 시작기이고, 실제 일은 내려받은 **새 버전의** `scripts/lib/install/update.mjs`가 한다(새 버전만 바뀐 파일 배치·설정 이름을 안다). 기본은 미리보기만, 반영은 미리보기가 준 지문을 단 `--yes <지문>`. 왜: `docs/adr/0009-update-record.md`, `docs/adr/0011-update-applied-in-persons-terminal.md`(0010을 대체).

하지 않는 것: pmaster가 아닌 라이브러리(npm, Gradle) 올리기, 새 규칙에 맞게 프로젝트 코드 고치기(검사가 실패하면 까닭만 보인다. 고치는 일은 사람이 프로젝트의 새 작업으로 한다), 옛 버전으로 되돌리기(기록이 있는 프로젝트에서 지금과 같거나 오래된 릴리스를 고르면 최신이라고 하고 끝남. 합친 업데이트는 git으로 되돌림).

고른 이유와 버린 방법은 [결정](../decisions/update-and-records.md), 겪은 일은 [배운 점](../lessons/update-and-records.md). 무엇을 막고 누가 반영하는지는 [새 버전 가져오기의 안전장치](pmx-update-safety.md), 릴리스에 서명하는 법은 [릴리스 서명 열쇠](../operations/release-signing.md)에 있다.

## 흐름

```mermaid
flowchart TD
  P["/pmx-update 또는 scripts/pmx-update"] --> R{"자율 작업(PMX_AUTO_RUN·살아 있는 실행 기록)? --yes인데 Claude Code나 Codex 안?"}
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
| pmaster 파일 | `install.mjs`의 `OWNED`: scripts/, .githooks/, 프로젝트의 pmaster 스킬, judge, settings.json, Codex가 읽는 파일(`CODEX_FILES`: `.codex/hooks.json`, `.codex/agents/judge.toml`, `.agents/skills/pmx-run/`), workflow.schema.json, SKILLS.md, CI 파일, CODEOWNERS, docs/pmaster/(예전 자리의 docs/configuration·how-it-works·documents도), docs/wiki·topics·adr의 README, docs/experts, `.github/`의 PR·이슈·릴리즈 템플릿(프로젝트가 고른 언어. 프로젝트에 자기 것이 있으면 그 종류는 넣지 않음, `ownTemplates`), product/README·AGENTS·CLAUDE, 디자인 폴더(`design/` 또는 `frontend/design/`)의 규칙, .editorconfig, THIRD_PARTY_NOTICES, init 프로젝트의 루트 package.json·lock·AGENTS.md·CLAUDE.md | 지금 파일의 지문이 기록과 같으면 바꿈·지움, 없으면 추가, 다르면 고를 것(기본 keep) |
| 블록 | adopt 프로젝트의 AGENTS.md·CLAUDE.md·.gitignore·THIRD_PARTY_NOTICES, init 프로젝트의 .gitignore(스킬 줄, settings.local.json, `/docs/raw/`)의 `pmaster:begin~end` | 블록 지문이 기록과 같으면 블록 안만 바꿈, 다르면 고를 것 |
| 설정 | `workflow.config.json` | 값은 그대로, 없는 항목은 새 버전 기본값, 예전 git 키(`branchStrategy` 등)는 같은 동작의 `git` 블록 |
| 프로젝트 것 | product/, PLAN.md, TASKS.md, README, docs/wiki/index.md(pmaster 표시가 있으면 다시 만듦), 프로젝트의 위키 페이지·topics·adr, docs/reference-code, 앱 코드, init 프로젝트의 .gitignore에서 블록 밖, .nvmrc, 답변 파일 | 손대지 않음 |

지문은 pmaster가 그 프로젝트에 맞게 바꿔 넣은 뒤의 내용으로 낸다(이름, 문서 언어, 폴더). 그래서 바꿔 넣은 파일도 프로젝트가 고친 것으로 보이지 않는다.

고를 것은 `--diff <경로>`로 두 쪽(지금 프로젝트 것과 새 버전)을 본다. 고를 것: `changed`(양쪽이 고침: keep·new·merge), `own`(pmaster가 새로 넣는 자리에 프로젝트 파일), `gone`(프로젝트가 지웠고 pmaster가 바꿈), `removed`(프로젝트가 고쳤고 pmaster가 지움). merge는 기준 버전 내용(아래, 지문이 기록과 같을 때만)으로 `git merge-file`, 충돌이면 keep. package.json을 keep하면 package-lock.json도 그대로.

init 프로젝트의 .gitignore(`docs/adr/0013-gitignore-block-in-init-projects.md`): 블록이 생기기 전에 만든 프로젝트는 pmaster가 쓴 줄(`.claude/skills/*`, `!.claude/skills/<pmaster 스킬>/`, 그 주석, `.claude/settings.local.json`)와 `/docs/raw/`만 빼고 `.claude/skills/*`가 있던 자리에 블록을 둔다. 다른 줄은 순서까지 그대로다. `.claude/skills/*` 줄이 없으면 고를 것(기본 keep, new는 파일 끝에 블록).

두 블록의 `/docs/raw/`(`RAW_RULE`. 위키로 정리한 문서의 원본, `docs/adr/0031-raw-documents-stay-out-of-git.md`)는 프로젝트가 이미 `docs/raw/`의 파일을 git에 올렸고 그 규칙이 없으면 넣지 않고 미리보기 `Notes`에 알린다(`ownRaw`). 규칙이 이미 있으면 빼지 않는다: 억지로 커밋한 원본 하나 때문에 나머지가 드러나면 안 된다. `ownDocs` 프로젝트에는 넣지 않는다.

기준 내용(`plannedAt`, `old-plan.mjs`, `docs/adr/0014-old-release-plans-itself.md`): merge와 기록 없는 프로젝트의 기준은 옛 릴리스의 자기 planner가 하위 프로세스에서 낸다. `install/update.mjs --dump-plan <파일> --project <경로>`가 버전 번호가 있는 JSON(`PLAN_VERSION`)을 쓰고, 그것이 없는 v1.0.0의 init은 `planFiles`를 부른다. 그 커밋이 릴리스 태그이고 대상의 조상일 때만 돌린다(기록의 `commit`은 누구나 고칠 수 있음). 안 되면(adopt v1.0.0: 그 planner는 아직 연결하지 않은 프로젝트만 계획함, 오류, 60초 초과, 모르는 버전) 새 버전 코드로 계획하고, 그것도 안 되면 옛 파일을 바이트 그대로 쓴다. 미리보기의 `Base files:` 줄이 어느 쪽인지 보인다.

기록(`.pmaster/installed.json`): `version`(그 커밋까지의 가장 새 릴리스 태그), `commit`, `source`(https만; 로컬 `--source`는 적지 않고 앞의 값을 둠), `files`(pmaster 파일마다 `sha256:<지문>`), `blocks`(블록마다 `sha256:<지문>`, 시작 표시부터 끝 표시까지), adopt 프로젝트는 `install`(adopt가 정한 `appPackage`·`ownDocs`와 프로젝트 파일에 맡긴 `skipped` 경로 — 업데이트도 같은 집합을 계획하고 `skipped`는 더하지 않음). 머리말 `sha256:`은 지문이 비밀값 검사에 걸리지 않게 하며(`docs/adr/0029-record-hashes-named-sha256.md`), `readRecord`가 떼고 읽는다. v2.0.0까지의 기록에는 없고 그대로 읽는다. 원본은 사용자 이름·토큰·질의를 뺀 https 주소이고, 공식 저장소의 어떤 표기(`.git` 없음, 대소문자)도 공식 주소로 적는다. 업데이트 뒤 기록에는 keep한 파일도 새 버전의 지문을 적는다(다음에도 프로젝트가 고친 파일로 보임). `.pmaster/`는 무시 목록에 그대로 두고 `git add -f`로 넣는다.

## 반영할 때의 규칙

- 폴더(`install.mjs`의 `foldersOf`): 새 버전의 파일을 프로젝트가 가진 자리로 계획한다. 화면의 자리는 만들 때 함께 만든 앱의 것이다. 기록에 적힌 디자인 규칙의 자리로 옛 구조(`frontend/`)인지 새 구조(`web/`)인지 가르고, 기록에 없으면 `apps`가 있거나 `web/`만 있을 때 새 구조로 본다. 프로젝트의 `ci.yml`이 그 폴더를 설치하지 않으면 `ci.yml`이 설치하는 첫 폴더를 쓴다(앱을 옮긴 프로젝트). 그래서 목록에 화면 앱을 더하거나 순서를 바꿔도 CI가 다른 앱으로 바뀌지 않는다. `ci.yml`에 설치 줄이 없을 때만 목록을 본다. 디자인 규칙은 `frontend/design/`이 있으면 거기, 없으면 기록에 적힌 자리다. 화면이 없고 기록에도 없으면 넣지 않는다. 그래서 옛 프로젝트에 `web/`이나 `design/`이 생기지 않고 CI의 `(cd frontend && npm ci)`도 그대로다. `apps`는 설정에 더하지 않는다. 앱 코드는 어느 쪽이든 손대지 않는다.
- 예전 답변 파일(`branchStrategy` 등, git 모드 전)은 프로젝트의 `git` 블록, 없으면 예전 키와 같은 동작의 git 모드로 읽는다(파일은 그대로).
- `docs/wiki/index.md`는 프로젝트의 문서로 만드는 파일이다. v2.0.0까지 쓰던 자리 `docs/INDEX.md`의 목차는 pmaster 표시가 있을 때만 지운다(`docs/adr/0030-wiki-by-kind-of-page.md`). 그 파일이 git에 없으면 지우지 않고, 합친 뒤 `npm run docs:index`로 지우라고 `Notes`가 말한다. `README.md`나 `PLAN.md`가 옛 자리를 적고 있으면 미리보기 `Notes`가 말한다(프로젝트 파일이라 고치지 않음). 없으면 만들어 더하고, pmaster 표시가 있는 것은 파일과 설정을 다 쓴 준비 worktree에서 그곳의 `docs-index.mjs`로 다시 만든다(문서 검사가 글자까지 비교하므로 새 버전의 형식에 맞춤). 표시가 없는 프로젝트의 목차는 손대지 않는다. adopt가 프로젝트 자체 문서를 검사 밖에 둔 곳(`ownDocs`)에는 더하지 않는다. 프로젝트가 자기가 고친 옛 `docs-index.mjs`를 keep하면 그 도구가 옛 자리에 쓰고 검사하므로, 새 자리의 목차를 빼고 옛 자리에 하나만 둔다.
- pmaster 사용법은 `docs/pmaster/`에 프로젝트의 문서 언어 하나로, 언어 표시 없는 이름으로 넣는다(`usageDoc`, `usageText`. 왜: `docs/adr/0061-usage-docs-apart-from-the-service-wiki.md`). 자기 문서를 쓰는 프로젝트(`ownDocs`)에도 넣는다. 그런 프로젝트의 `pmx-ask`와 `AGENTS.md`는 위키 대신 그 프로젝트의 문서를 가리키게 바꿔 넣는다(`adopt.mjs`의 `ASK_OWN_DOCS`, `agentsBlock`). 두 원본의 그 문장을 고치면 표도 고친다. 맞지 않으면 연결이 실패한다.
  - `AGENTS.md`의 규칙 표에서 어떤 줄은 프로젝트에 넣을 때 빠진다(`transform`의 CODEOWNERS 줄, `agentsBlock`의 `off`). 줄 앞부분의 글자로 찾으므로, 글자를 바꾸면 말없이 남고 다른 규칙과 한 줄로 합치면 그 규칙도 함께 빠진다. 글자가 바뀐 것은 `short-root-rules.test.mjs`가 만든 프로젝트의 표를 보고 잡지만, 합친 것은 잡지 못한다.
  - 루트 `AGENTS.md`와 `pmx-run`은 어느 프로젝트에나 가고 거의 모든 작업에서 읽힌다. 그래서 pmaster에만 있는 파일(번호가 붙은 결정 기록, 설치 코드)을 이름으로 대지 않고, 검사가 안에서 판정하는 법은 위키나 스크립트의 주석에 쓴다. 같은 테스트가 크기의 한도와 이름을 댄 경로가 있는지를 본다.
  - 예전 자리(`OLD_USAGE`)의 파일은 고치지 않았으면 지운다. 고쳤으면 고를 것(`removed`, 기본 keep)이고, 미리보기 `Notes`가 새 자리와 `new`가 그 파일을 지운다는 것을 말한다. 예전 자리와 새 자리를 둘 다 고쳤으면 둘 다 그대로 두고, 합치는 것은 사람이 한다. 기록에 없는 `docs/configuration.md`는 프로젝트의 것이라 손대지 않는다. 기록이 없는 프로젝트에서는 기준 버전의 것과 견주고, 고를 것으로 남는다.
  - `README.md`나 `PLAN.md`가 지운 자리를 적고 있으면 `Notes`가 말한다.
  - `docs/pmaster`나 그 안의 사용법 파일이 링크이거나 폴더가 아닌 파일이면 미리보기에서 거절한다. 링크를 따라 업데이트 브랜치 밖에 쓰게 되기 때문이다.
  - 그 폴더에 이름이 다른 프로젝트의 파일이 있으면 그대로 두고 `Notes`가 말한다. 새로 연결할 때는 어떤 파일이든 있으면 거절한다.
- `.codex/hooks.json`이 고를 것이면(프로젝트가 자기 것을 쓰거나 고침) `Notes`가 keep하는 동안 Codex에서 pmaster의 검사가 돌지 않는다고 말한다. 새로 연결할 때는 그 파일이 있으면 거절한다([Codex로 연 세션](codex-sessions.md)).
- `docs/topics/`는 새로 만들거나 연결하는 프로젝트에 넣지 않는다. 안내 파일(`docs/topics/README.md`)이 아직 있는 프로젝트에만 그 파일을 새 글로 바꿔 준다(`managed`). 폴더를 지운 프로젝트에는 묻지도 다시 넣지도 않는다. pmaster 저장소의 `docs/topics/README.md`는 그 원본이라 남아 있다.
- 자기 문서를 쓰는 프로젝트인지(`ownDocs`)는 기록의 `install`이 먼저 정한다. 거기 없으면 기록에 위키나 주제 문서의 안내 파일이 있는지, 기록도 없으면 그 파일에 pmaster 표시(`GUIDE_MARK`)가 있는지로 본다. 둘 다 없으면 자기 문서를 쓰는 것이다. 잘못 보면 업데이트가 위키의 규칙과 문서 읽기 규칙을 뺀다.
- 서비스 위키에 페이지가 하나도 없으면 `Notes`가 `/pmx-wiki start`를 알려 준다(`TASKS.md`는 프로젝트 것이라 작업을 더하지 않음). `ownDocs`에는 알리지 않는다.
- 문서 검사를 켠 프로젝트에 pmaster 표시가 없는 `docs/wiki/`(대소문자 무관)가 있으면(폴더와 숨은 파일만 든 진짜 폴더는 빼고. 파일, 링크, 서브모듈은 프로젝트 것으로 봄) 미리보기에서 거절한다(`ownWiki`). 그대로 두면 프로젝트의 문서가 위키 페이지로 검사되어 CI가 실패한다. 폴더 이름을 바꾸고 커밋한 뒤 다시 한다. 문서 검사를 끈 프로젝트(`ownDocs`)는 그대로 업데이트한다.
- 명령의 출력은 영어다(`pmx-init`과 같음). `/pmx-update` 스킬이 `docsLanguage`로 풀어 말한다. 세션 시작 알림만 그 언어로 나온다.
- verify 뒤: VERIFIED이고 `git.autoCommit`이 true일 때만 커밋한다. 아니면 커밋 명령을 보인다. push, PR, 머지는 늘 명령만 보인다. NOT VERIFIED나 INCONCLUSIVE면 커밋하지 않고 준비 worktree에 올려 둔(staged) 채로 끝난다(exit 1).
- 반영 위치: 미리보기·반영은 `git.mergeInto` 브랜치에서만 한다(다른 브랜치면 거절 — 그 브랜치의 합치지 않은 일이 업데이트 브랜치에 섞이지 않게). 반영은 프로젝트 옆 worktree(`<프로젝트>-pmx-update-<버전>`)의 새 브랜치에 쓰고 그곳에서 verify를 돌린다. 그 브랜치나 폴더가 이미 있으면 거절한다. 사람의 checkout과 그 안에서 도는 Claude Code 세션의 hook·guard는 사람이 합칠 때까지 옛 버전 그대로다. 되돌리기는 `git worktree remove --force <worktree> && git branch -D <브랜치>`.
- 의존성 설치: verify 앞의 `scripts/worktree-deps`는 30분에 스스로 끊는다(T-077, [자율 작업: 세션과 작업 폴더](autonomous-sessions.md)의 "의존성 설치"). 실패하거나 끊기면 그 출력과 함께 알리고 verify로 간다. 빠진 것은 verify가 정한다.
- 기록 없는 프로젝트: 태그마다 scripts/·.githooks/·.claude/skills/의 추적 파일이 같은 수를 세어 가장 많은 태그(같으면 새 것)를 보이고, 절반 미만이면 모름. `--base <태그>`를 줘야 반영. 기록이 없으면 프로젝트에 없는 파일은 지운 것이 아니라 추가로 본다. 옛 릴리스도 새 버전 코드도 옛 트리를 계획할 수 없으면(v1.0.0 adopt) 옛 파일을 바이트 그대로 기준으로 쓰고 블록은 기준 없음(고를 것)으로 둔다. 실제 v1.0.0으로 만든 init·adopt 프로젝트에서 반영과 verify VERIFIED를 확인했다(2026-12-17).

## 세션 시작 알림

기록이 있는 프로젝트에서만 SessionStart hook(`skills-hook.mjs` → `update/notice.mjs`)이 하루 한 번까지 `git ls-remote --tags`(3초, 묻기 없음)를 하고 `.pmaster/state/update-check.json`에 남긴다. 새 릴리스가 있으면 docsLanguage로 한 줄. 실패하면 아무것도 안 보인다. 기록의 원본이 공식 저장소일 때만 묻는다. pmaster 자신에는 기록이 없어 묻지 않는다.

## 한계

- 머리말 없는 옛 기록이 이력에 있는 프로젝트는 이력 전체를 보는 비밀값 검사(CI에 비교할 앞 커밋이 없을 때)에 걸린다. 새 커밋만 보는 PR과 push의 검사는 그 커밋이 옛 꼴의 줄을 다시 더할 때만 걸린다(새 꼴로 온 업데이트의 revert, 옛 버전으로 만든 연결 브랜치). 막힌 연결 PR은 그 브랜치를 버리고 새 버전으로 다시 연결하는 것이 가장 쉽다. `.gitleaksignore`의 예외는 커밋 번호에 묶여 있어 squash로 합치면 다시 걸린다. 예외에 적을 값(Fingerprint)은 `scripts/check-secrets`가 적으라고만 하고 보여 주지 않는다. `gitleaks git --log-opts=<범위> --redact -v`로 본다.
- 64자 16진수를 모두 잡는 자기 규칙을 `.gitleaks.toml`에 더한 프로젝트는 머리말이 있어도 지문마다 걸린다. 그 규칙은 프로젝트의 선택이라 pmaster가 피해 가지 않는다. 프로젝트의 `.gitleaks.toml`과 `.gitleaksignore`는 업데이트가 만들거나 고치지 않는다.
- 대부분의 테스트 릴리스는 scripts/verify를 짧은 대역 스크립트로 바꾼다. 실제 verify는 `scripts/test/pmx-update-real.test.mjs` 하나가 최소 구성 init 프로젝트로 돌린다(약 6초, gitleaks 필요).
- 기록 없는 adopt 프로젝트는 adopt가 넘긴 파일(`skipped`)을 모른다. 루트·docs/ CODEOWNERS는 따로 보고, 나머지는 고를 것(기본 keep)으로 보인다.
- 기준을 새 버전 코드로 계획한 때(`Base files: … this release's code`)는 옛 버전이 실제로 넣은 것과 다를 수 있다(그래서 사람이 `--base`로 확인).

## 확인하지 않은 것

- 공식 저장소에서 https로 받는 것과 실제 세션 시작 알림(T-034). 시험은 로컬 원본과 저장해 둔 확인 결과로 한다.

원본: `product/features/pmx-update/`, `product/features/pmx-update-followups/`, `product/features/installed-json-alarm/`의 기획서(커밋 99839c5b), `product/features/no-topics-folder/`, `product/features/wiki-frame/`, `product/features/wiki-ingest/`, `product/features/wiki-in-services/`, `product/features/wiki-update-checks/`의 기획서(커밋 51a81996), `docs/topics/pmx-update.md`(흐름, 파일 종류, 안전장치의 반영 규칙, 세션 시작 알림, 알려진 한계. 2026-12-26에 옮김)
