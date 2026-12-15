---
description: Read when changing how a protected-path patch is approved with [적용] [자세히 보기] [거절] and applied once by the agent.
paths:
  - scripts/lib/approve.mjs
  - .claude/skills/pmx-correct/**
---
# 안전장치 변경 버튼 승인

보호 경로(`scripts/`, `.claude/`, `workflow.*.json` 등, `scripts/lib/guard.mjs`의 `PROTECTED`)를 바꿔야 할 때 AI는 패치를 만들고 파일마다 쉬운 말 요약을 붙여 [적용] [자세히 보기] [거절]로 묻는다. 사람이 [적용]을 고르면 AI가 그 패치만 한 번 적용한다. 사람이 `! git apply`로 직접 적용하는 길도 그대로다. 왜 이렇게 했는지는 `docs/adr/0007-protected-patch-button-approval.md`.

## 흐름

```mermaid
flowchart TD
  A[AI: .pmaster/patches/이름.patch, sha256] --> B["AskUserQuestion: 안전장치 변경 … (경로, sha256 앞 16자, 파일마다 하는 일·약해지나)"]
  B --> C{사람의 답}
  C -->|자세히 보기| D[hook이 읽은 stat·원문을 AI가 그대로 보여 줌] --> B
  C -->|거절| E[적용 안 함]
  C -->|적용| F{"hook (auto/hook.mjs → approve.mjs) 확인"}
  F -->|안 맞음| G[기록 안 함, 이유를 AI에게]
  F -->|맞음| H[".pmaster/state/approved/sha256.patch 복사, approvals.json 기록, progress.md 줄"]
  H --> I["AI: git apply .pmaster/state/approved/sha256.patch"]
  I --> J{"guard: 정확한 명령, 같은 세션, 안 쓴 기록, 해시, --check"}
  J -->|통과| K[기록을 씀으로, 적용]
  J -->|--check 실패| L[막음, 기록은 그대로]
  J -->|그 밖| M[막음]
```

## hook이 [적용]을 기록하는 조건

| 조건 | 아니면 |
|---|---|
| 질문이 하나, 하나만 고르기, 머리가 `안전장치 변경` | 기록 안 함 |
| 답이 정확히 `적용` (`거절`은 적용 안 함, `자세히 보기`는 원문, 그 밖의 답은 아무것도 안 함) | 기록 안 함 |
| 사람이 쓰는 창: `CLAUDE_CODE_ENTRYPOINT=cli`, `CLAUDE_CODE_SESSION_ATTENDED=1`, `PMX_AUTO_RUN` 없음 | 기록 안 함(화면 없는 세션·자율 작업) |
| 질문에 `.pmaster/patches/<이름>.patch` 하나와 그 파일의 sha256 앞 16자 이상 | 기록 안 함(질문 뒤 파일이 바뀜) |
| 이진·링크·권한 바뀜·이름 바꾸기·복사가 없고, `..`·`.git/`·`.pmaster/state` 경로를 쓰지 않음 | 기록 안 함 |
| `git apply --numstat`이 읽은 모든 파일이 질문에 있고, "하는 일"·"약해지나"가 파일 수만큼 | 기록 안 함 |
| 승인 장치 파일(`approve.mjs`, `guard.mjs`, `auto/hook.mjs`, `.claude/settings*.json`)을 바꾸면 "승인 방식"이라는 말 | 기록 안 함 |
| `git apply --check` 통과 | 기록 안 함 |

기록: `.pmaster/state/approvals.json`의 `approvals[]`에 `{ sha, patch, files, session, at, used: false }`, 패치 내용은 `.pmaster/state/approved/<sha256>.patch`. 진행 중 기능이 있으면 그 progress.md에 `- <날짜> protected patch: approved <경로> (sha256 <16자>) <파일들> by person`. 둘 다 guard가 AI의 쓰기를 막는 곳이다.

## guard가 허락하는 조건

명령 전체가 정확히 `git apply .pmaster/state/approved/<sha256>.patch`이고(앞에 변수, 옵션, `&&` 뒤 다른 명령 없음), 작업 폴더가 프로젝트 맨 위, 복사본 내용의 해시가 이름과 같고, 같은 세션의 쓰지 않은 기록이 있고, `git apply --check`가 통과할 때. 잠금 안에서 기록을 `used: true`로 바꾸고 허락한다. 다른 형태는 지금까지처럼 보호 경로 패치로 막힌다. guard는 Bash로 `scripts/lib/auto/hook.mjs`, `scripts/lib/approve.mjs`를 실행하는 것도 막는다(꾸민 hook 입력이 사람의 답처럼 보이므로).

## 알려진 한계

- guard는 첫 층이다. `node -e`로 hook 모듈을 불러 꾸민 답을 넣거나 `.pmaster/state`에 직접 쓰는 것은 막지 못한다. CODEOWNERS·CI가 강제한다.
- 요약이 맞는지는 장치로 증명하지 않는다. [자세히 보기]가 원문을 준다.
- 실제 Claude Code 창에서 [적용]의 왕복은 단위 테스트(hook 입력·출력)로만 확인했다. 같은 `tool_response.answers`를 `/pmx-auto` [시작]이 이미 쓴다.
- 승인을 쓴 뒤 사람이 Bash 실행 허락을 거절하면 그 승인은 사라진다(다시 물음).
