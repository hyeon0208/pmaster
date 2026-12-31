---
description: pmaster 새 버전을 가져올 때의 안전장치: 태그 서명 확인, 약해지는 변경, 누가 반영하나, 준비 worktree의 보호, 원본의 자리
paths:
  - scripts/pmx-update
  - scripts/lib/update/**
  - scripts/lib/install/update.mjs
  - scripts/lib/install/ci-changes.mjs
  - scripts/lib/install/install.mjs
  - scripts/lib/install/adopt.mjs
  - scripts/lib/guard.mjs
---
# 새 버전 가져오기의 안전장치

전체 흐름과 파일 종류는 [pmaster 새 버전 가져오기](pmx-update.md)에 있다.

## 안전장치

- 서명된 태그(`update/signature.mjs`의 `checkTag`, `docs/adr/0012-release-tags-signed-by-registered-key.md`): 시작기가 새 릴리스의 코드를 돌리기 전에, 프로젝트에 이미 있는 `scripts/lib/update/allowed_signers`(ssh 공개 열쇠)로 태그를 확인한다. 열쇠가 있으면 그 열쇠의 ssh 서명이고 태그 안 이름이 같아야 하며, 아니거나 확인할 수 없으면 미리보기도 거절한다(원본이 어디든). ssh 서명만 받고 사용자의 git 서명 설정은 쓰지 않는다. 확인한 태그의 커밋을 꺼내 쓴다(같은 이름의 브랜치에 속지 않음). 열쇠를 바꿨거나 다른 저장소의 릴리스면 사람이 그것을 확인하고 새 pmaster clone에서 `--project`로 돌린다. 거절하는 글이 이 길을 말한다. 열쇠가 없으면 `signature: not checked`만 보인다. v2.0.0부터 쓰는 열쇠와 예비 열쇠가 들어 있다([릴리스 서명 열쇠](../operations/release-signing.md)).
- 약해지는 변경(`--accept-weaker`가 더 필요): 릴리스가 CHANGELOG에 적은 `- WEAKER: <글>`(기준 뒤부터 대상까지의 모든 절과 `Unreleased`, 자르지 않음), 보호 파일 삭제, `.claude/settings.json`의 hook(이벤트·matcher·명령 묶음) 빠짐 — matcher를 좁히거나 다른 이벤트로 옮겨도, `.github/CODEOWNERS` 줄 빠짐, `allowed_signers` 줄이 빠지거나 더해짐, CI 워크플로(`ci-changes.mjs`의 `ciChanges`)의 머리말·job 머리·step 본문이 같은 순서로 그대로 남지 않음(빼고 보는 것: 주석, step 이름, action 버전)과 자기 `permissions`를 가진 새 job, 프로젝트에 루트·docs/ CODEOWNERS가 있는데 `.github/CODEOWNERS`를 더하기(GitHub가 그것을 먼저 읽음), 프로젝트가 고친 검사 장치(⚠) 파일을 새 버전으로 바꾸기. 미리보기 맨 위.
  - 릴리스가 적은 줄은 스크립트가 찾은 것에 더하기만 한다. 찾은 것을 빼는 방법은 없다.
- 지문: `--yes`에는 미리보기가 준 지문이 있어야 한다. 대상, 기준, 파일마다의 일과 고른 것, 설정, 약해지는 변경이 하나라도 달라지면 지문이 달라 거절한다.
- 자율 작업이 도는 동안에는 미리보기도 거절한다(`liveRun`: `PMX_AUTO_RUN`이 있거나, 실행 기록의 프로세스가 살아 있음).
- 알림만: 바뀌는 검사 장치(⚠) 파일 수, 공식 저장소가 아닌 원본, 옮긴 hook(`Moved hooks`: 이벤트·matcher·스크립트 이름이 같고 새 자리가 이 릴리스의 ⚠ 파일. 옛 스크립트가 지워지는 것도 약화로 세지 않는다. 프로젝트가 그 스크립트를 고쳤으면 약화다), 더해진 CI step·job, 대상 버전의 CHANGELOG 절이 없음(약화를 적지 않았다는 뜻이지 안전하다는 뜻이 아님).
- 반영하는 사람: `--yes`는 업데이트 스크립트(`update/run.mjs`, 엔진 `install/update.mjs`도)가 Claude Code나 Codex 안(CLAUDECODE나 CODEX_THREAD_ID가 있음)에서 거절한다. 사람이 그 밖의 터미널에서 실행한다(창의 `! …`도 Claude Code 안이라 거절됨). AI가 이 표시를 지우는 흔한 명령은 guard가 막는다(`env-files.mjs`, 첫 겹: `env -u $X`처럼 변수로 만든 이름과 CLAUDECODE를 지우는 `node -e`·`python -c`·`perl -e`·`ruby -e`도 막음). 미리보기는 AI도 돌린다. guard는 pmx-update 명령 글을 따로 해석하지 않는다 — 2026-12-17 검토 3회 동안 명령 해석을 넓힐수록 평소 명령(`$?`)을 막거나 `cd` 우회 같은 구멍이 남았다.
- 준비 worktree: `<프로젝트>-pmx-update-<버전>`의 보호 경로는 자율 작업이 아닐 때도 guard가 이 checkout의 보호 경로처럼 다룬다(`contextFor`의 `others`). 사람이 커밋하기 전에 AI가 그곳의 안전장치 파일을 Edit·Write·cp 등으로 바꾸지 못한다. 그곳을 향한 git은 읽기(status·diff·log·show·`stash list` 등)와 add·commit·push·refspec 없는 fetch만 되고(`stagingOpen`), 나머지(stash·checkout·reset·clean·rebase …)와 밖에서 부른 `git worktree move`·강제 `remove`는 사람이 한다. 강제가 아닌 `remove`는 변경이 있으면 git이 스스로 거절하므로 연다. 이름이 정확히 `-pmx-update-v1.2.3` 모양인 worktree만이다. 다른 worktree(scratch 복사본, 병렬 작업 폴더)는 자율 작업에서만 지킨다.
- 원본: 기록은 커밋된 파일이라 누구나 고칠 수 있다. 기록의 원본이 공식 저장소가 아니면 명령줄 `--source`로 직접 적어야 받고, 세션 시작 알림은 공식 저장소에만 묻는다.

## 느슨해진 점을 적기

pmaster의 검사나 안전장치를 느슨하게 하는 변경은 **같은 변경에서** `CHANGELOG.md`의 `Unreleased` 절에 `- WEAKER: <지금은 어떻게 되고 전에는 어땠나>`를 한 줄씩 적는다. 적지 않으면 업데이트하는 사람이 모르고 받는다.

- `Unreleased`의 줄도 세는 것은 일부러 그런 것이다(`declaredWeaker`). 릴리스 때 제목을 버전으로 바꾸지 않아도 빠지지 않는다.
- 여러 줄로 적어도 한 항목으로 이어 읽는다. 미리보기에는 항목마다 하나씩 보인다.
- 업데이트 테스트의 가짜 릴리스는 자기 변경 기록을 쓴다(`scripts/test/pmx-update-helpers.mjs`). 그래서 실제 변경 기록에 `WEAKER`가 있어도 "느슨해진 점이 없다"를 보는 테스트가 깨지지 않는다.

## 한계

- 준비 worktree의 git 규칙은 명령 글만 읽는 첫 겹이라 모든 git 명령을 보지는 못한다(이 checkout과 같은 빈틈).
- guard는 CLAUDECODE를 지우는 모든 방법을 보지는 못한다.
- CLAUDECODE 확인은 스크립트가 하는 첫 겹이라 지나갈 수 있는 길이 남아 있다. 반영은 옆 worktree의 새 브랜치에만 되고 사람의 checkout·세션은 바뀌지 않으며 합치기는 사람·CI가 한다.
- 약해지는 변경은 바이트로 알 수 있는 것과 릴리스가 스스로 적은 것만 잡는다. 적지 않은 검사 코드 안의 완화는 ⚠ 파일 목록으로만 알린다.
- CI 비교는 YAML 파서 없이 줄로 읽는다. 읽지 못한 job은 빠진 것으로 본다. action은 버전만 빼고 보므로 소유자가 바뀌면 약화다. 뜻이 같아도 기존 step의 글이 바뀌면 약화로 나온다(도구 버전 올리기 포함). 기존 job에 더해진 step이 뒤의 검사를 무력하게 할 수 있어 이름을 알림으로 보인다.

## 확인하지 않은 것

- 실제 Claude Code 창에서 AI가 Apply 줄을 돌릴 때 거절되는지(T-034).
- 공식 저장소의 진짜 서명된 태그로 업데이트할 때 서명이 맞다고 나오는지. 시험은 자기 열쇠와 로컬 원본으로 한다.

원본: `product/features/pmx-update/`, `product/features/pmx-update-followups/`의 기획서와 검토 기록(커밋 99839c5b), `docs/topics/pmx-update.md`(안전장치, 알려진 한계. 2026-12-26에 옮김), `product/features/weaker-notes/`의 기획서(커밋 6eb4f2fb)
