---
description: Read when you wonder why a protected file edit goes to Claude Code's permission prompt and no approval record is kept, or want to change how protected changes are approved.
---
# 0007 보호 파일 변경은 Claude Code 허락 창으로 묻고 승인 기록을 두지 않는다

- 날짜: 2026-12-16
- Status: accepted by hyeonjun (2026-12-16, 한 장 승인과 방식 선택)
- 기능: `product/features/protected-approve/`
- 관련: `docs/project/adr/0002-protected-paths-are-applied-by-a-person.md`(사람이 `! git apply`로 적용하는 길은 그대로 남음)

## 맥락

보호 경로(`scripts/`, `.claude/`, `workflow.*.json` …) 변경은 AI가 패치를 만들고 사람이 `! git apply`로 붙여 넣었다. 수고만 들고 승인의 질은 오르지 않는다. 2026-12-15 자율 작업 초안(PR #34)은 AskUserQuestion [적용]을 hook이 파일에 기록하고 guard가 그 기록을 믿었는데, 검토 4회차 내내 AI가 hook 스크립트를 가짜 입력으로 돌리거나 기록 파일을 직접 써서 승인을 꾸밀 수 있었다(glob, 뒤에 붙인 `--check`, `node -e`, 심볼릭 링크 …). AI는 사용자와 같은 OS 계정으로 코드를 돌리므로, 파일·대화 기록·비밀값·TTY에 기댄 근거는 모두 꾸밀 수 있다.

## 선택지

| 선택지 | 근거 | 남는 구멍 |
|---|---|---|
| hook이 쓰는 승인 기록 (PR #34) | 파일 | 가짜 stdin, 파일 직접 쓰기 |
| 대화 기록의 AskUserQuestion 답 | `~/.claude/projects` | `echo >>`로 덧붙이기 |
| hook만 아는 비밀값, TTY 확인 | 파일·환경 변수·키보드 | 같은 계정이 읽음, 가짜 터미널·키 보내기 |
| heredoc `git apply` 한 번에 `ask` | Claude Code 창 | 모양 해석, 창 잘림, 제어 문자, git 설정, 이름 바꾸기 |
| **보호 파일 Edit·Write에 `ask`** | Claude Code 창과 그 diff | 아래 결과 |

## 결정

guard는 보호 소스 파일 하나를 고치는 Edit·Write·MultiEdit 호출에 PreToolUse `permissionDecision: "ask"`를 돌려주고(`scripts/lib/protected-ask.mjs`), 같은 글을 `systemMessage`로도 낸다. 묻는 조건은 사람이 답할 수 있는 모드(`default`·`auto`; `acceptEdits`는 hook `ask`가 창을 띄우는지 문서에 없어 막음, PR #41 검토), 사람이 있는 터미널 세션(`attended()`: SDK·`-p`·`--permission-prompt-tool` 세션은 프로그램이 답할 수 있어 막음, 2026-12-16 코드 검토), 자율 작업이 아님, 링크를 거치지 않고 제어·방향 문자가 없는 프로젝트 안 경로, `.git/`·`.pmaster/state/`·검사 증거·자율 작업 기록이 아님이다. 그 밖은 지금처럼 막는다. 승인 기록은 두지 않는다. Bash 명령과 MCP 쓰기는 창을 얻지 못한다.

## 결과

- 승인은 Claude Code 창에서 사람이 한 답뿐이다. AI가 만든 기록·대화 기록·hook 실행은 판정을 바꾸지 못한다(`forgery-no-effect`). hook 스크립트 실행을 막는 명령 규칙이 필요 없다.
- 창에 보이는 변경과 적용되는 변경이 같다는 것은 Claude Code가 보장한다. 파일마다 창이 뜬다.
- 2026-12-16 실제 세션 시험: 창에 diff는 보였지만 `permissionDecisionReason`은 보이지 않았다. 그래서 같은 글을 `systemMessage`로도 낸다(보이는지는 사람 확인 작업에서 본다).
- 남는 구멍: guard를 거치지 않는 직접 수정(`node -e`, 기존 구멍, CODEOWNERS·CI), 사람이 둔 PermissionRequest hook·mod나 AI가 사용자 설정에 심은 자동 허락 hook, Claude Code의 "다시 묻지 않기"·허용 규칙이 hook `ask`를 건너뛰는지(머지 전 사람 시험, 건너뛰면 머지 안 함), 약화를 작은 변경으로 나눠 승인받기.
- 되돌리기 어려운 점: AI가 보호 파일을 바꾸는 공식 통로가 생긴다. guard는 `decide`의 한 갈래로 되돌릴 수 있지만 스킬·안내도 함께 바꿔야 한다.
