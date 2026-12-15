---
description: Read when you wonder how /pmx-status and resume compute the stage of a task, why pmx-run records a judge line, or want to change a stage rule.
---
# 0006 작업 단계는 기록에서 계산한다

- 날짜: 2026-12-16
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/resume-and-list/` (intent 2 단계 계산)

## 맥락

intent는 진행 중 작업의 단계를 AI가 짐작하지 않고 기록에서 계산하기를 바란다(기획, 디자인, 테스트 먼저, 구현, 검토·판정, 반영, 멈춤). 판정(judge 에이전트) 결과는 지금까지 어디에도 적지 않았고, pmx-run은 VERIFIED 뒤 판정 전에 작업을 TASKS.md의 완료로 옮긴다. 풀 리퀘스트는 squash로 머지되어 작업 브랜치는 반영 뒤에도 base보다 앞서 있다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 기존 기록(progress.md 줄, red 기록, verify 증거, git)에서 계산하고 판정 줄 하나를 새로 적게 함 | 새 상태 파일 없음. 사람이 같은 기록을 읽을 수 있음 | 기록 형식에 기대므로 형식이 바뀌면 계산도 바꿔야 함 |
| 단계마다 상태 파일(`.pmaster/state/stage.json`)을 씀 | 읽기 쉬움 | 기록과 어긋날 수 있고, 지우면 단계를 잃음 |
| 판정·반영을 빼고 "검토 뒤"로 묶음 | 단순 | intent 단계 표와 다르고 다음 할 일이 덜 정확함 |

## 결정

- 단계는 기존 기록(TASKS.md, progress.md의 날짜 기록 줄, red 기록, verify 증거, git)에서 읽기만 해서 계산한다. 단계마다의 근거는 `docs/topics/status-and-resume.md`에 둔다(여기에 다시 적지 않음).
- 이 작업의 기록이 어디서 시작하는지는 pmx-run 1절이 쓰는 `- <date> task: <id>` 줄로 정한다. 그 줄이 없는 옛 기록만 마지막 승인 줄로 자른다.
- 판정은 pmx-run 5절이 `- <date> judge: <verdict> (<판정 키>)`로 적는다. 판정 키는 HEAD에, 커밋 안 한 변경이 있으면 그 변경의 해시를 더한 것(`scripts/pmx-status judge-key`)이라 `git.autoCommit` false(작업 트리를 판정)에서도 판정 뒤 바뀐 것을 알아본다.
- 반영 여부는 base(`origin/<base>` 먼저)의 TASKS.md가 그 작업을 완료로 적었는지로 본다.
- 날짜로 시작하는 목록 줄만 기록으로 친다(결정 줄이 형식을 인용해도 세지 않음).

## 이유

판정 키를 HEAD와 작업 트리에 맞춰 보면 옛 커밋이나 판정 뒤 바뀐 작업 트리의 판정을 쓰지 않고, pmx-run 6절이 판정 뒤 progress.md만 커밋하는 흐름은 그대로 반영으로 이어진다. base의 TASKS.md로 반영 여부를 보면 squash 머지 뒤에도 세션마다 "반영 대기"가 뜨지 않는다.

## 바꿀 때 비용

`scripts/lib/status.mjs`의 `taskStage`·`activeTask`·`judged`와 그 테스트(`scripts/test/resume-and-list.test.mjs`)만 바꾸면 된다. 기록 형식(progress.md 줄)이 바뀌면 같이 바꾼다.
