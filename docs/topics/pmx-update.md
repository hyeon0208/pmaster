---
description: Read when changing how a connected project takes a new pmaster release (/pmx-update), its record .pmaster/installed.json, or the session-start release notice.
paths:
  - scripts/pmx-update
  - scripts/lib/update/**
  - scripts/lib/install/update.mjs
  - scripts/lib/install/install.mjs
  - scripts/lib/install/adopt.mjs
  - scripts/lib/protected-ask.mjs
  - scripts/lib/guard.mjs
---
# pmaster 새 버전 가져오기(pmx-update)

pmx-init이나 pmx-init --adopt로 연결한 프로젝트가 pmaster 새 릴리스(태그 `v1.0.0` 이상)를 가져온다. 프로젝트의 `scripts/pmx-update`는 얇은 시작기이고, 실제 일은 내려받은 **새 버전의** `scripts/lib/install/update.mjs`가 한다(새 버전만 바뀐 파일 배치·설정 이름을 안다). 기본은 미리보기만, 반영은 미리보기가 준 지문을 단 `--yes <지문>`. 왜: `docs/adr/0009-update-record.md`, `docs/adr/0010-update-apply-asked-in-prompt.md`.

## 흐름

```mermaid
flowchart TD
  P["/pmx-update 또는 scripts/pmx-update"] --> R{자율 작업? PMX_AUTO_RUN 또는 살아 있는 실행 기록}
  R -->|예| X[거절, 아무것도 안 바꿈]
  R -->|아니오| C["원본을 임시 폴더에 clone (--source, 아니면 공식 저장소. 기록의 원본이 공식이 아니면 --source로 직접 적어야 함), 태그 고름"]
  C --> E["새 버전의 install/update.mjs --project"]
  E --> U{기록의 버전 >= 대상?}
  U -->|예| OK[최신입니다]
  U -->|아니오| PL["계획: 파일마다 같음·바꿈·추가·지움·고를 것, 블록, 설정 합치기, 약해지는 변경, 지문"]
  PL --> PV[미리보기 출력]
  PV -->|--yes 없음| END[끝]
  PV -->|"--yes 지문 (guard가 허락 창으로)"| CK{지문 같음, 기록 없으면 --base, WEAKER면 --accept-weaker, 깨끗한 작업 트리, git.mergeInto 브랜치에 있음}
  CK -->|아니오| X
  CK -->|예| B["옆 worktree에 새 브랜치 chore/pmx-update-버전(지금 HEAD = mergeInto에서), 쓰기, 기록, git add -f. 사람의 checkout은 그대로"]
  B --> V["그 worktree에서 worktree-deps, scripts/verify"]
  V -->|VERIFIED| CM["autoCommit이면 커밋, push·PR·머지 명령 안내"]
  V -->|실패| NM["합치지 말 것, 이유, 되돌리기 명령 (exit 1)"]
```

## 파일 종류

| 종류 | 무엇 | 업데이트 |
|---|---|---|
| pmaster 파일 | `install.mjs`의 `OWNED`: scripts/, .githooks/, 프로젝트의 pmaster 스킬, judge, settings.json, workflow.schema.json, SKILLS.md, CI 파일, CODEOWNERS, docs/configuration·how-it-works·documents, docs/topics·adr의 README, product/README·AGENTS·CLAUDE, frontend/design 규칙, .editorconfig, THIRD_PARTY_NOTICES, init 프로젝트의 루트 package.json·lock·AGENTS.md·CLAUDE.md | 지금 파일의 지문이 기록과 같으면 바꿈·지움, 없으면 추가, 다르면 고를 것(기본 keep) |
| 블록 | adopt 프로젝트의 AGENTS.md·CLAUDE.md·.gitignore·THIRD_PARTY_NOTICES의 `pmaster:begin~end` | 블록 지문이 기록과 같으면 블록 안만 바꿈, 다르면 고를 것 |
| 설정 | `workflow.config.json` | 값은 그대로, 없는 항목은 새 버전 기본값, 예전 git 키(`branchStrategy` 등)는 같은 동작의 `git` 블록 |
| 프로젝트 것 | product/, PLAN.md, TASKS.md, README, docs/INDEX.md, 프로젝트의 topics·adr, docs/reference-code, 앱 코드, init 프로젝트의 .gitignore, .nvmrc, 답변 파일 | 손대지 않음 |

고를 것은 `--diff <경로>`로 두 쪽(지금 프로젝트 것과 새 버전)을 본다. 고를 것: `changed`(양쪽이 고침: keep·new·merge), `own`(pmaster가 새로 넣는 자리에 프로젝트 파일), `gone`(프로젝트가 지웠고 pmaster가 바꿈), `removed`(프로젝트가 고쳤고 pmaster가 지움). merge는 기준 버전 내용(그 커밋을 새 버전 코드로 다시 계획해 지문이 기록과 같을 때만)으로 `git merge-file`, 충돌이면 keep. package.json을 keep하면 package-lock.json도 그대로.

기록(`.pmaster/installed.json`): `version`(그 커밋까지의 가장 새 릴리스 태그), `commit`, `source`(https만; 로컬 `--source`는 적지 않고 앞의 값을 둠), `files`(pmaster 파일마다 sha256), `blocks`(블록마다 sha256, 시작 표시부터 끝 표시까지), adopt 프로젝트는 `install`(adopt가 정한 `appPackage`·`ownDocs`와 프로젝트 파일에 맡긴 `skipped` 경로 — 업데이트도 같은 집합을 계획하고 `skipped`는 더하지 않음). 원본은 사용자 이름·토큰·질의를 뺀 https 주소이고, 공식 저장소의 어떤 표기(`.git` 없음, 대소문자)도 공식 주소로 적는다. 업데이트 뒤 기록에는 keep한 파일도 새 버전의 지문을 적는다(다음에도 프로젝트가 고친 파일로 보임). `.pmaster/`는 무시 목록에 그대로 두고 `git add -f`로 넣는다.

## 안전장치

- 약해지는 변경(`--accept-weaker`가 더 필요): 보호 파일 삭제, `.claude/settings.json`의 hook(이벤트·matcher·명령 묶음) 빠짐 — matcher를 좁히거나 다른 이벤트로 옮겨도, `.github/CODEOWNERS` 줄 빠짐, 프로젝트에 루트·docs/ CODEOWNERS가 있는데 `.github/CODEOWNERS`를 더하기(GitHub가 그것을 먼저 읽음), 프로젝트가 고친 검사 장치(⚠) 파일을 새 버전으로 바꾸기. 미리보기 맨 위.
- 알림만: 바뀌는 검사 장치(⚠) 파일 수, 공식 저장소가 아닌 원본.
- guard(`guard.mjs` `updateCall`, `protected-ask.mjs` `updateApply`): 명령어 자리(VAR=, time·sudo·timeout·nice·env·xargs 같은 감싸는 명령, node·bash·sh·zsh 다음)의 낱말이 `pmx-update`·`update/run.mjs`·`install/update.mjs`이거나 그것으로 펼쳐질 수 있는 glob(`pmx-upd?te`, `lib/upd*/run.mjs`)·`$`·치환이고, `--yes`(또는 `$`·치환·glob 낱말)가 있으면 적용 호출로 본다. `bash -c`·`sh -c`·`eval`·`node -e`의 글, `$(…)`, 파이프로 셸·xargs에 넘기는 것, 그 이름을 인자로 받아 실행하는 다른 프로그램(`find -exec` 등)도 본다. grep·rg·git·echo 같은 글만 다루는 명령의 인자(검색어, 커밋 메시지)와 heredoc 본문은 호출이 아니다. 명령 전체가 그 한 줄이고 명령어가 글자 그대로 그 파일일 때만 허락 창(ask)에 보내고, 다른 적중, 사람이 답할 수 없는 모드(default·auto 밖, 사람 없는 세션), 자율 작업 세션은 막는다. 창의 ⚠(`--accept-weaker`)는 셸이 넘기는 낱말로 본다(따옴표를 친 것도).
- 원본: 기록은 커밋된 파일이라 누구나 고칠 수 있다. 기록의 원본이 공식 저장소가 아니면 명령줄 `--source`로 직접 적어야 받고, 세션 시작 알림은 공식 저장소에만 묻는다.
- 예전 답변 파일(`branchStrategy` 등, git 모드 전)은 프로젝트의 `git` 블록, 없으면 예전 키와 같은 동작의 git 모드로 읽는다(파일은 그대로).
- 새 버전의 docs guard가 쓰는 `docs/INDEX.md`가 없으면 프로젝트의 topics·adr로 만들어 더한다(있으면 손대지 않음). adopt가 프로젝트 자체 문서를 검사 밖에 둔 곳(`ownDocs`)에는 더하지 않는다.
- 반영 위치: 미리보기·반영은 `git.mergeInto` 브랜치에서만 한다(다른 브랜치면 거절 — 그 브랜치의 합치지 않은 일이 업데이트 브랜치에 섞이지 않게). 반영은 프로젝트 옆 worktree(`<프로젝트>-pmx-update-<버전>`)의 새 브랜치에 쓰고 그곳에서 verify를 돌린다. 사람의 checkout과 그 안에서 도는 Claude Code 세션의 hook·guard는 사람이 합칠 때까지 옛 버전 그대로다. 되돌리기는 `git worktree remove --force <worktree> && git branch -D <브랜치>`.
- 기록 없는 프로젝트: 태그마다 scripts/·.githooks/·.claude/skills/의 추적 파일이 같은 수를 세어 가장 많은 태그(같으면 새 것)를 보이고, 절반 미만이면 모름. `--base <태그>`를 줘야 반영. 기록이 없으면 프로젝트에 없는 파일은 지운 것이 아니라 추가로 본다. 새 버전 코드로 옛 트리를 계획할 수 없으면(옛 AGENTS.md·ci.yml) 옛 파일을 바이트 그대로 기준으로 쓰고 블록은 기준 없음(고를 것)으로 둔다. 실제 v1.0.0으로 만든 init·adopt 프로젝트에서 반영과 verify VERIFIED를 확인했다(2026-12-17).

## 세션 시작 알림

기록이 있는 프로젝트에서만 SessionStart hook(`skills-hook.mjs` → `update/notice.mjs`)이 하루 한 번까지 기록의 원본에 `git ls-remote --tags`(https만, 3초, 묻기 없음)를 하고 `.pmaster/state/update-check.json`에 남긴다. 새 릴리스가 있으면 docsLanguage로 한 줄. 실패하면 아무것도 안 보인다.

## 알려진 한계

- 반영 허락 창이 실제 Claude Code에서 뜨는지, 승인된 Bash 허용 규칙이 hook의 ask를 건너뛰는지는 확인하지 못했다(T-023과 같은 사람 확인).
- guard는 명령 글을 보는 첫 겹이다. 스크립트 파일이나 일부 셸 확장 기교(`$'…'`, 변수에 넣은 이름 등)로 엔진을 부르면 지나갈 수 있다(기존 guard와 같은 한계). 반영은 옆 worktree의 새 브랜치에만 되고 사람의 checkout·세션은 바뀌지 않으며 합치기는 사람·CI가 한다. 엔진 안의 사람 확인은 T-035.
- 테스트 릴리스는 scripts/verify를 짧은 대역 스크립트로 바꾼다. 업데이트 뒤 실제 verify를 돌리는 느린 테스트(또는 CI 작업)는 T-035.
- 약해지는 변경은 바이트로 알 수 있는 것만 잡는다. 검사 코드 안의 완화는 ⚠ 파일 목록으로만 알린다. 릴리스가 스스로 약화를 적는 방식, CI 단계 비교, 서명된 태그는 아직 없다.
- 기록 없는 adopt 프로젝트는 adopt가 넘긴 파일(`skipped`)을 모른다. 루트·docs/ CODEOWNERS는 따로 보고, 나머지는 고를 것(기본 keep)으로 보인다.
- 기록 없는 프로젝트의 기준 내용은 새 버전 코드로 옛 트리를 계획한 것이라, 옛 버전이 실제로 넣은 것과 다를 수 있다(그래서 사람이 `--base`로 확인).
- init 프로젝트의 .gitignore는 다루지 않아 새 스킬 폴더가 무시 목록에 걸릴 수 있다. 반영은 `git add -f`로 넣는다.
