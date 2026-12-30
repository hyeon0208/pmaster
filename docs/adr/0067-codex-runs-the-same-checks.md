---
description: Read when you wonder why Codex goes through the same guard and plan gate, why an edit it would have to ask about is blocked, why verify refuses in a Codex session without a trace, or why Claude reviews there only after a person turns it on.
---
# 0067 Codex도 같은 검사를 거치고, Claude에는 사람이 켠 뒤에만 코드를 보낸다

- 날짜: 2026-12-30
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/codex-basic-flow/` (TASKS.md T-069). 0021(구독 중인 Codex)을 Codex에서 연 세션으로 넓힘

## 맥락

hook, 스킬, 하위 에이전트가 Claude Code의 설정에만 있어서, Codex로 열면 `AGENTS.md`의 글만 남고 막는 것이 없었다. Codex CLI 0.163.0에도 hook이 있고 설정의 꼴이 거의 같지만 다르게 도는 것이 있다(시험한 표는 기획서에 있음).

## 선택지

| 정할 것 | 고른 것 | 고르지 않은 것과 까닭 |
|---|---|---|
| 규칙을 두는 곳 | 지금 검사를 그대로 쓰고 입력만 바꾸는 얇은 층(`scripts/lib/codex/`) | Codex용 규칙을 따로: 두 벌이 어긋남. git hook과 CI에만 맡기기: 기획 승인과 보호 파일을 고치기 전에 막지 못함 |
| 사람에게 물어야 하는 수정 | 막고 패치를 사람에게 부탁 | 묻기: Codex는 hook이 묻게 하면 그 명령을 실행함 |
| 판정하지 못하는 호출 | 막음(작업 폴더를 모름, 읽을 수 없는 패치, 모르는 도구, 글자를 더 받는 셸) | 통과: 무엇이 바뀌는지 아무도 보지 않음 |
| 신뢰하지 않은 hook | 도구 앞의 hook이 부를 때마다 흔적을 새로 남기고, 새 흔적이 없으면 `scripts/verify`와 `scripts/land`가 거절 | 문서에만 적기: Codex가 말없이 건너뛰어 사람이 모름. pmaster가 대신 신뢰하기: 그 확인은 사람 것 |
| 시간을 넘긴 검사 | 검사를 따로 띄우고 Codex의 제한보다 먼저 끊어서 막음 | 제한을 길게만 두기: 넘기면 Codex가 명령을 실행함 |
| 스크립트에서 부른 셸의 폴더 | 스크립트의 글에서 읽고, 값 그대로 적지 않았으면 막음 | 명령 앞에 폴더를 확인하는 글을 붙이기: 사람이 허락하는 명령과 저장된 허락이 달라짐. 늘 세션의 폴더로 보기: 다른 폴더에서 도는 명령을 잘못 판정함 |
| `.codex/`와 pmaster의 `.agents/` 스킬의 보호 | 보호 표의 행. pmaster 자신의 `.github/CODEOWNERS` 두 줄만 사람에게 남김(T-253) | guard에 따로 둔 규칙(처음에 고른 것): Claude Code에서 물을 수 없고 업데이트 미리보기가 ⚠로 세지 않음 |
| 기본 검토자 | 세션을 연 AI의 하위 에이전트. Codex에서는 Codex | 늘 Claude: Codex만 쓰는 사람은 리뷰를 할 수 없음 |
| Claude를 켜는 법 | 사람이 자기 터미널에서 `scripts/pmx-config reviewer` | 창에서 묻기: Codex에는 사람의 답을 받는 hook이 없어 AI가 스스로 켤 수 있음. 로그인돼 있으면 바로 쓰기: 보낸 코드는 되돌릴 수 없음 |

## 결정

- 규칙은 한 벌이다. 새 검사를 더하면 Codex에서도 돌게 `scripts/lib/codex/events.mjs`가 부르는 함수에 넣는다.
- Claude에 대한 답은 0021의 파일에 Codex에 대한 답과 나란히, 서로 지우지 않게 둔다. 보내는 것이나 학습·요금 안내가 바뀌면 `CLAUDE_QUESTION_VERSION`을 올린다.
- Claude는 빈 폴더에서 도구(Claude Code에 든 MCP 서버의 것까지), 내 설정 없이 돌고 API 키를 받지 않는다. API 요금으로 로그인돼 있으면 부르지 않는다. 자리의 규칙은 0021과 같다(한 자리, 코드의 문제 찾기와 하나뿐인 자리는 아님).
- Codex에서 "Codex 쓰기"라는 답은 자리를 더하지 않는다. 나머지 자리가 이미 Codex다.

## 결과

- 사람이 `/hooks`에서 신뢰해야 하고, `.codex/hooks.json`이 바뀔 때마다 다시 해야 한다. 그래서 이 파일은 작게 두고 바뀔 것은 `scripts/lib/`에 둔다.
- 흔적은 실수를 알아채는 것이지 증명이 아니다. 뒤는 전처럼 git hook, CI, 보호 규칙이 본다.
- Codex 버전이 바뀌어 입력의 꼴이 달라지면 모르는 것으로 보고 막힌다.
- 자율 작업, 병렬 세션, 프로젝트 만들기와 연결은 Codex에서 하지 않는다.
