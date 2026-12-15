---
description: Read when you wonder how a person approves a protected-path patch with a button and why the agent applies only a copy in .pmaster/state/approved, or want to change that approval path.
---
# 0007 보호 경로 패치는 버튼 승인 뒤 AI가 그 복사본만 한 번 적용한다

- 날짜: 2026-12-16
- Status: accepted by 자율 작업 (not reviewed by a person). 버튼 승인 자체와 "그 세션에서만, 시간 제한 없음"은 사람이 2026-12-15에 intent로 승인했다.
- 기능: `product/features/protected-approve/`
- Supersedes: `docs/project/adr/0002-protected-paths-are-applied-by-a-person.md` (사람이 `! git apply`로 적용하는 길은 그대로 남음)

## 맥락

보호 경로(`scripts/`, `.claude/`, `workflow.*.json` …) 변경은 AI가 패치를 만들고 사람이 `! git apply`로 붙여 넣어 적용했다. 붙여 넣기는 승인이 아니라 수고이고, 패치 원문은 읽기 어려워 읽지 않고 실행하게 된다. 사람은 쉬운 말 요약을 읽고 버튼 하나로 승인하되, AI가 승인을 지어내거나 다른 패치를 끼워 넣을 수 없어야 한다. 이 작업은 자율 작업으로 만들어 `.claude/settings*.json`을 바꿀 수 없었다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 이미 걸린 PostToolUse(AskUserQuestion) hook(`auto/hook.mjs`)이 `안전장치 변경` 질문을 `approve.mjs`로 넘기고, [적용]이면 패치를 `.pmaster/state/approved/<sha256>.patch`로 복사, guard는 정확히 그 복사본의 `git apply` 한 번만 허락 | 설정을 바꾸지 않음. 복사본은 AI가 쓸 수 없어 확인과 적용 사이에 바꿀 틈이 없음 | 자율 작업 hook 파일에 다른 일이 섞임. 질문 형식(경로·해시)을 AI가 지켜야 함 |
| 같은 방식이되 원래 `.pmaster/patches/` 파일을 적용 때 해시로 비교 | 복사본이 없어 단순 | 동시에 보낸 다른 도구 호출로 확인과 적용 사이에 파일을 바꿀 수 있음 |
| settings.json에 AskUserQuestion 전용 PreToolUse·PostToolUse hook | 질문을 보이기 전에 검사·스냅숏 가능 | 이 실행에서 불가 |
| 사람이 `/pmx-apply`를 치는 명령 | 질문 도구에 기대지 않음 | 버튼보다 수고가 큼. 답을 hook이 받는 것은 `/pmx-auto` [시작]이 이미 보여 줌 |

## 결정

첫째 선택지. 질문에는 패치 경로와 sha256 앞 16자, 패치가 쓰는 모든 파일과 파일마다 "하는 일"·"약해지나"가 있어야 하고, 승인 장치 파일을 바꾸면 "승인 방식"을 말해야 한다. hook은 사람이 쓰는 창(`CLAUDE_CODE_ENTRYPOINT=cli`, `CLAUDE_CODE_SESSION_ATTENDED=1`, `PMX_AUTO_RUN` 없음)의 정확한 `적용` 답만 기록하고, 이진·링크·권한·이름 바꾸기·`.pmaster/state`·`.git` 패치와 지금 맞지 않는 패치는 기록하지 않는다. guard는 Bash로 hook 스크립트를 실행하는 것을 막는다(꾸민 답).

## 결과

- 사람은 요약을 읽고 [적용] 하나로 반영한다. [자세히 보기]는 hook이 읽은 원문을 준다.
- 승인은 그 세션에서 한 번. `git apply --check`가 실패하면 승인은 남는다.
- guard는 첫 층이다. `node -e`처럼 코드가 직접 쓰거나 hook을 부르는 것은 막지 못한다. 그래서 승인 기록과 progress.md의 `by person` 줄은 사람이 눌렀다는 증명이 아니고, 승인 수로 세지 않는다. CODEOWNERS·CI가 강제한다.
- 1회차 검토(2026-12-16) 뒤: [자세히 보기]의 원문과 [적용]의 영수증은 hook이 `systemMessage`로 사람에게 직접 보이고, [적용]은 그 세션에서 [자세히 보기]로 마지막에 보여 준 패치에만(경로가 달라도) 기록된다.
- 2회차 검토(2026-12-16) 뒤: 명령 낱말을 읽는 hook 스크립트 금지로는 "AI가 승인을 지어낼 수 없다"를 지킬 수 없다(glob, 변수, `find -exec`, `| sh`, `node -e`). 그래서 guard는 승인된 정확한 적용 명령을 그냥 허락하지 않고 `permissionDecision: "ask"`로 Claude Code 자신의 허락 창에 올린다. Claude Code 문서에 따르면 hook의 ask는 자동 모드의 분류기가 대신 답하지 않고 물을 사람이 없으면 거절된다. 사람이 설치한 PermissionRequest hook이나 mod는 답할 수 있고, bypassPermissions에서의 동작은 확인되지 않아 그 모드에서는 막는다. 꾸민 기록은 이 창을 띄울 뿐이다. 대가로 [적용] 뒤 한 번 더 허락해야 한다. hook 스크립트 금지는 이 프로젝트의 두 파일로 좁힌 첫 층으로 남는다(다른 `approve.mjs`를 막던 것을 고침). guard의 승인 쪽은 `scripts/lib/approve-apply.mjs`로 떼었다(guard가 task-state를 불러오지 않게).
- 다른 설계(검토 의견, T-019): guard가 보호 경로 패치에 PreToolUse `permissionDecision: "ask"`로 Claude Code 자체의 허락 창을 띄우고, 요약을 패치 머리말에서 읽어 보이면 승인 기록·복사본·잠금·hook 스크립트 금지가 모두 빠진다. 세 단추와 [자세히 보기]를 잃고, bypassPermissions에서의 동작과 긴 이유가 잘리는지 확인되지 않았으며, 사람의 intent(단추 뒤 AI가 적용)를 바꿔야 해서 이번에는 고르지 않았다.
- 요약이 맞는지는 장치로 증명하지 않는다(intent 범위 밖). 그래서 [자세히 보기]를 늘 둔다.
- 3회차 검토(2026-12-16) 뒤: hook이 해시를 본 뒤 같은 경로를 git으로 다시 읽어 그 사이에 파일을 바꿀 틈이 있었다("복사본이라 바꿀 틈이 없다"는 앞의 말은 복사 전에는 틀렸음). 이제 hook의 모든 검사와 guard의 허락 창 글은 해시를 본 바이트의 사본에서 git으로 읽는다. hook 스크립트 실행 금지는 프로그램을 돌리는 명령에서만 보게 좁혀(읽기·복사·`node --check`는 그대로) 다른 명령을 막던 것을 없앴다. 다른 설계(검토 의견): 기록 없이 guard가 보호 경로 `git apply`마다 복사본을 떠 `ask`와 `updatedInput`으로 묻는 것 — 기록·`shown[]`·hook 스크립트 금지를 뺄 수 있지만 승인된 기준(approve-records, apply-once, check-before-consume)이 기록을 전제해 사람 결정이 필요하다(T-019 ⑥).
