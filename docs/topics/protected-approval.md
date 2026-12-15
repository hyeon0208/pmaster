---
description: Read when changing how a protected-path patch is approved with [적용] [자세히 보기] [거절] and applied once by the agent.
paths:
  - scripts/lib/approve.mjs
  - scripts/lib/approve-apply.mjs
  - scripts/lib/guard.mjs
  - .claude/skills/pmx-correct/**
---
# 안전장치 변경 버튼 승인

보호 경로(`scripts/`, `.claude/`, `workflow.*.json` 등, `scripts/lib/guard.mjs`의 `PROTECTED`)를 바꿔야 할 때 AI는 패치를 만들고 파일마다 쉬운 말 요약을 붙여 [적용] [자세히 보기] [거절]로 묻는다. 사람이 [적용]을 고르면 AI가 그 패치만 한 번 적용하는데, 적용 명령은 Claude Code가 사람에게 자기 허락 창으로 한 번 더 묻는다(hook의 `ask`). 이 허락 창이 진짜 관문이다: AI는 답할 수 없고, Claude Code 문서에 따르면 자동 모드의 분류기가 대신 답하지 않으며 물을 사람이 없는 세션(`claude -p`)에서는 거절된다. 다만 사람이 설치한 PermissionRequest hook이나 mod는 이 창에 답할 수 있고, bypassPermissions 모드에서 hook의 ask가 어떻게 되는지는 확인되지 않아(T-018) 그 모드에서는 guard가 적용을 막는다. 사람이 `! git apply`로 직접 적용하는 길도 그대로다. 왜 이렇게 했는지는 `docs/adr/0007-protected-patch-button-approval.md`.

## 흐름

```mermaid
flowchart TD
  A[AI: .pmaster/patches/이름.patch, sha256] --> B["AskUserQuestion: 안전장치 변경 … (경로, sha256 앞 16자, 파일마다 하는 일·약해지나)"]
  B --> C{사람의 답}
  C -->|자세히 보기| D["hook이 읽은 stat·원문을 사람에게 직접(systemMessage), 이 세션·경로에 보여 준 해시 기록"] --> B
  C -->|거절| E[적용 안 함]
  C -->|적용| F{"hook (auto/hook.mjs → approve.mjs) 확인"}
  F -->|안 맞음| G[기록 안 함, 이유를 AI에게]
  F -->|맞음| H[".pmaster/state/approved/sha256.patch 복사, approvals.json 기록, progress.md 줄, 사람에게 영수증"]
  H --> I["AI: git apply .pmaster/state/approved/sha256.patch"]
  I --> J{"guard: 정확한 명령, 같은 세션, 안 쓴 기록, 해시, --check"}
  J -->|통과| K["기록을 씀으로, permissionDecision ask"] --> N{"Claude Code 허락 창 (사람)"}
  N -->|허락| O[적용]
  N -->|거절| P[적용 안 함, 승인은 씀]
  J -->|--check 실패| L[막음, 기록은 그대로]
  J -->|그 밖| M[막음]
```

## hook이 [적용]을 기록하는 조건

| 조건 | 아니면 |
|---|---|
| 질문이 하나, 하나만 고르기, 머리가 `안전장치 변경` | 기록 안 함 |
| 선택지가 정확히 `적용`·`자세히 보기`·`거절` 셋, 설명은 비었거나 정해진 글(`이 패치를 이 세션에서 한 번 적용`, `패치 원문 보기`, `적용하지 않음`) | 기록 안 함 |
| 답이 정확히 `적용` (`거절`은 적용 안 함, `자세히 보기`는 원문, 그 밖의 답은 아무것도 안 함) | 기록 안 함 |
| 사람이 쓰는 창: `CLAUDE_CODE_ENTRYPOINT=cli`, `CLAUDE_CODE_SESSION_ATTENDED=1`, `PMX_AUTO_RUN` 없음 | 기록 안 함(화면 없는 세션·자율 작업) |
| 질문에 `.pmaster/patches/<이름>.patch` 하나와 그 파일의 sha256 앞 16자 이상 | 기록 안 함(질문 뒤 파일이 바뀜) |
| 이 세션에서 [자세히 보기]로 무엇이든 보여 줬다면, 마지막에 보여 준 것과 같은 해시(경로가 달라도) | 기록 안 함(보여 준 뒤 바뀌거나 다른 파일) |
| 이진·링크·권한 바뀜·이름 바꾸기·복사가 없고, `..`·`.git/`·`.pmaster/state` 경로를 쓰지 않음(패치 머리와 `git apply --numstat` 둘 다로 봄) | 기록 안 함 |
| `git apply --numstat`이 읽은 모든 파일이 질문에 경로 그대로(더 긴 경로의 일부가 아니게) 있고, "하는 일"·"약해지나"가 파일 수만큼 | 기록 안 함 |

hook은 패치 파일을 한 번 읽어 해시를 보고, 그 뒤의 검사(`--numstat`, `--summary`, `--check`, `--stat`)는 모두 그 바이트를 임시 폴더에 쓴 사본으로 한다. `.pmaster/patches/<이름>.patch`를 다시 읽지 않으므로 검사 사이에 파일을 바꿔도 검사한 것과 기록하는 것이 같다.
| 승인 장치 파일(`approve.mjs`, `approve-apply.mjs`, `guard.mjs`, `auto/hook.mjs`, `.claude/settings*.json`)을 바꾸면 "승인 방식"이라는 말 | 기록 안 함 |
| `git apply --check` 통과 | 기록 안 함 |

기록: `.pmaster/state/approvals.json`의 `approvals[]`에 `{ sha, patch, files, executables, summary, session, at, used: false }`, [자세히 보기]는 `shown[]`에 `{ session, patch, sha, at }`, 패치 내용은 `.pmaster/state/approved/<sha256>.patch`. 진행 중 기능이 있으면 그 progress.md에 `- <날짜> protected patch: approved <경로> (sha256 <16자>) <파일들> by person (적용 answer; applied only after Claude Code's own prompt) — summary: …`. 30일 지난 기록과 그 복사본, 하루 지난 `shown[]`은 다음 기록 때 지운다. `.pmaster/state`는 guard가 AI의 도구 쓰기를 막는 곳이다. 이 줄은 기록일 뿐 사람이 눌렀다는 증명이 아니다(알려진 한계). 지금 이 기록을 승인 수로 세는 코드는 없고, 세지 않는다.

hook의 글은 두 갈래다. 모델에게는 `additionalContext`, 사람에게는 `systemMessage`([자세히 보기]의 원문, [적용]의 영수증: 경로·해시·git이 읽은 파일·새 실행 파일(`new file mode 100755`), 기록하지 않은 이유). 질문의 머리·단추·"하는 일"·"약해지나"·"승인 방식"은 `docsLanguage`와 상관없이 한국어 그대로다(hook이 이 말로 찾는다).

## guard가 허락하는 조건

명령 전체가 정확히 `git apply .pmaster/state/approved/<sha256>.patch`이고, 작업 폴더가 프로젝트 맨 위, 복사본 내용의 해시가 이름과 같고, 같은 세션의 쓰지 않은 기록이 있고, `git apply --check`가 통과할 때(`scripts/lib/approve-apply.mjs`). 잠금 안에서 기록을 `used: true`로 바꾸고, 그냥 허락하지 않고 `permissionDecision: "ask"`로 사람에게 묻는다. 묻는 글의 파일 목록과 새 실행 파일은 guard가 승인된 복사본의 바이트에서 git으로 다시 읽어 만든다(기록의 `files`·`patch`는 쓰지 않음). 기록에서는 AI가 쓴 요약만 "기록된 요약(AI가 쓴 글)"으로 붙이고, "기록에 따르면 [적용]을 골랐다(증명 아님), 고르지 않았다면 거절하라"고 적는다. bypassPermissions 모드에서는 묻지 않고 막는다(승인은 남음). 승인된 복사본을 적용하는 다른 형태(앞에 변수, 옵션, `timeout` 같은 감싸기, `&&` 뒤 다른 명령, `patch`)는 무엇을 쓰든 막고, 하위 폴더에서 치면 "맨 위 폴더에서" 하라고 막는다(승인은 남음). 자율 작업 세션(`PMX_AUTO_RUN`)에서는 승인을 쓰지 않는다.

guard는 첫 층으로, 프로그램을 돌리는 명령(`node`·`nodejs`·`bun`·`deno`·`sh` 계열, 경로로 부른 명령, `git bisect`·`submodule`·`difftool`·`mergetool`·`rebase`·`filter-branch`)에서만 본다: 낱말이나 대입 값이 이 프로젝트의 `scripts/lib/auto/hook.mjs`·`scripts/lib/approve.mjs`로 풀리거나(대소문자 무시, 링크를 푼 실제 경로), 그 파일에 맞는 glob(`h*.mjs`, `hoo[k].mjs`, `{auto/hook,x}.mjs`)이거나, 펼칠 수 없는 변수 뒤에 그 이름이 오면(`$D/hook.mjs`) 막는다. 읽을 수 없는 패턴(`a[a.length-1]`, `[2026-12-16]`)은 파일 이름으로 보지 않는다. `cd -P`·`cd --`도 따라간다. 읽기·복사·확인 명령(`cat`, `sed -n`, `awk`, `test -f`, `cp`, `node --check`, `git diff` 등)과 다른 폴더의 `approve.mjs`, 이름을 글로 담은 낱말(`--rule "… scripts/lib/approve.mjs"`)은 막지 않는다. `timeout`·`gtimeout`(`--signal`·`--kill-after` 포함)·`stdbuf`·`xargs`(`-J`·`-R`·`-S` 포함)·`caffeinate`(`-t`·`-w`)는 모든 검사에서 벗겨서 안의 명령을 본다. 그래서 `… | xargs rm -rf`처럼 지울 대상이 보이지 않는 큰 삭제는 이제 모든 프로젝트에서 막힌다(`xargs -I{} rm -rf /tmp/…/{}`는 그대로, CHANGELOG에 적음).

## 알려진 한계

- guard는 첫 층이다. hook 스크립트 실행 금지는 낱말을 읽어 짐작할 뿐이라 이런 것은 막지 못한다(기준 no-fake-hook의 "어떤 형태로든"을 지키지 못함, T-018): `node -e`로 hook 모듈 불러오기, `.pmaster/state`에 직접 쓰기, 프로젝트 밖으로 복사한 hook, `find … -exec node {} \;`, `env -S '…'`, 낱말을 만드는 명령 치환(`node scripts/lib/auto/$(echo hook).mjs`; 경로가 그대로 든 `$(echo scripts/lib/auto/hook.mjs)`는 막힘), `echo '…' | sh`와 here-doc, `xargs -I{} sh -c '…'`, 괄호 하위 셸 안의 `cd`(`(cd scripts/lib/auto && node hook.mjs)`), zsh만의 glob(`**/`, `(.)` 같은 한정자, `~+`), 따옴표로 한 낱말이 된 명령(`git submodule foreach 'node …'`, `git difftool -x 'node …'`). 그래서 `approvals.json`과 progress.md의 `by person` 줄은 사람이 눌렀다는 증명이 아니다. 꾸민 기록으로는 Claude Code 허락 창을 띄울 수 있을 뿐이고, 그 창의 파일 목록은 복사본에서 읽으므로 기록으로 바꿀 수 없다. 사람 없이 보호 경로를 바꾸는 다른 길(`echo 'git apply …' | sh`)은 이 기능 전부터 있던 첫 층의 한계이고 CODEOWNERS·CI가 강제한다.
- [적용] 뒤 Claude Code 허락 창에서 한 번 더 허락해야 한다(intent 성공 기준 1의 "한 번으로"와 다름, T-018에서 사람이 확인). 허락 창이 뜨기 전에 승인을 쓰므로 거기서 거절하면 그 승인은 사라진다(다시 물음).
- 요약이 맞는지는 장치로 증명하지 않는다. 질문 글과 단추 설명은 AI가 쓰고, hook은 형식만 본다. [자세히 보기]의 원문과 [적용]의 영수증은 hook이 `systemMessage`로 직접 보인다.
- 실제 Claude Code 창에서 [적용]의 왕복과 PostToolUse `systemMessage`가 사람에게 보이는 모습은 단위 테스트(hook 입력·출력)로만 확인했다. 같은 `tool_response.answers`를 `/pmx-auto` [시작]이 이미 쓰고, `systemMessage`는 문서에 모든 hook에 받는 필드로 적혀 있다(T-018에서 사람이 확인).
- 승인 장치가 자율 작업 hook 파일(`auto/hook.mjs`)을 거쳐 들어온다. 사람이 settings.json을 바꿀 때 따로 떼는 것은 T-019.
