---
description: Read when you wonder why /pmx-status is answered by the prompt hook without the model and why the session-start summary comes from skills-hook.mjs, or want to move them into hooks of their own.
---
# 0005 /pmx-status는 프롬프트 hook이 모델 없이 답한다

- 날짜: 2026-12-16
- Status: accepted by 자율 작업 (not reviewed by a person). 명령 이름 `/pmx-status`(터미널 `scripts/pmx-status`)는 사람이 2026-12-15에 확인했다.
- 기능: `product/features/resume-and-list/`

## 맥락

intent는 작업 목록을 AI 없이 스크립트 출력으로 보여 주고(사용량이 거의 들지 않게), 새 세션 시작 안내에 진행 중 작업의 요약을 넣기를 바란다. 이 작업은 자율 작업으로 만들었고, 자율 실행의 리더는 `.claude/settings*.json`을 바꿀 수 없다(새 hook 줄을 넣을 수 없음). `/pmx-auto status`는 이미 UserPromptSubmit hook이 프롬프트를 막고 답을 이유로 돌려주는 방식으로 모델 없이 돈다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 이미 걸린 `stage-line.mjs`(UserPromptSubmit)가 정확히 `/pmx-status`·`/pmx-status all`일 때만 막고 목록을 보여 줌, 세션 요약은 이미 걸린 `skills-hook.mjs`(SessionStart) | 설정을 바꾸지 않음. `/pmx-auto status`와 같은 방식. 모델 사용량 0 | 한 파일이 두 가지 일을 함. "절대 막지 않는다"던 hook이 한 입력에서는 막음 |
| settings.json에 `/pmx-status` 전용 hook과 세션 요약 hook을 새로 넣음 | 파일마다 한 가지 일 | 이 실행에서 불가. 새 프로젝트 설정도 바뀜 |
| 스킬이 모델에게 `scripts/pmx-status`를 돌리게 함 | 단순 | 모델을 거쳐 사용량이 듦(intent와 다름) |
| 이미 걸린 `auto/hook.mjs`(UserPromptSubmit, `/pmx-auto status`를 답하는 곳)가 `/pmx-status`도 답함 | stage-line이 계속 막지 않음 | 자율 작업 hook에 상관없는 명령이 섞임. 자율 작업 문서·고정 복사본 규칙의 범위가 넓어짐 |

## 결정

- `stage-line.mjs`는 입력 전체가 정확히 `/pmx-status` 또는 `/pmx-status all`일 때만 `decision: block`으로 `scripts/pmx-status`와 같은 글을 돌려준다. 다른 입력은 지금처럼 막지 않고, 오류면 아무것도 내지 않는다.
- `.claude/skills/pmx-status/SKILL.md`(모델 호출 끔)는 명령 메뉴에 보이게 하려고 둔다. hook이 돌지 않았을 때만 모델이 `scripts/pmx-status`를 실행해 그대로 보인다.
- 세션 시작 요약은 `skills-hook.mjs`가 중복 스킬 안내와 한 JSON 객체로 낸다(사람에게 systemMessage, 모델에게 additionalContext, 진행 중 작업이 없으면 내지 않음). `docs-guard.mjs`의 모델용 "In progress:" 한 줄은 문서 목록과 함께 그대로 둔다(사람에게는 보이지 않음).
- 어떤 입력이 `/pmx-status`인지는 `scripts/lib/status-command.mjs` 한 곳에서 정하고 두 hook이 함께 쓴다.
- `/pmx-status`가 막힌 프롬프트에서는 `auto/hook.mjs`가 끝난 자율 작업의 한 번뿐인 요약을 쓰지 않는다(막힌 프롬프트의 문맥은 버려지므로).

## 이유

사람이 정한 "AI 없이"를 설정을 바꾸지 않고 지키는 것은 첫째와 넷째다. 넷째는 자율 작업 hook(고정 복사본으로 도는 범위)에 자율 작업과 상관없는 명령을 넣게 되어, 작업 흐름의 hook인 stage-line에 두었다. 같은 막기 방식이 `/pmx-auto`에서 이미 쓰인다. 막는 조건을 입력 전체 일치로 좁혀 다른 입력이 사라질 위험을 없앴다.

## 바꿀 때 비용

hook을 따로 나누려면 `.claude/settings.json`(새 프로젝트에 복사됨)에 줄을 넣고 두 파일에서 해당 부분을 옮기면 된다. 사용자가 보는 동작은 같다.

## 확인 못 함

실제 Claude Code 창에서 `/pmx-status`가 막혀 그 글이 사람에게 보이는지, 세션 시작 systemMessage가 보이는지는 이 실행에서 시험하지 못했다(hook 입력·출력 단위 테스트만).
