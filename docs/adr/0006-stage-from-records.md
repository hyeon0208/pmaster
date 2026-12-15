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

| 단계 | 근거 |
|---|---|
| 기획 | `task-state.mjs`의 missing(승인 줄·intent 절) 또는 acceptance.json 없음 |
| 디자인 | design이 none이 아니고 디자인 폴더나 `[frontend]`·`[design]` 태그가 있는데 `approval: design` 줄도 `design:` 생략 메모도 없음(버그 제외) |
| 테스트 먼저 | base에 없는 새 기준이 있는데 red 기록에 그 항목이 없고 이 브랜치의 커밋이 acceptance.json을 바꾸지 않음(새 기준이 없으면 건너뜀) |
| 멈춤 | 마지막 verify 실행의 `sameFailure`, 또는 그 실행 뒤의 Stop hook `allowed stop` 줄(구현보다 먼저 봄) |
| 구현 | 마지막 verify가 VERIFIED가 아님(통과 수는 마지막 result.json, 없으면 "통과 수 모름") |
| 검토·판정 | VERIFIED 뒤 `review: code` 줄이 없으면 검토, 있으면 판정 |
| 반영 | 브랜치 이름의 작업 번호가 완료에 있고 base(먼저 `origin/<base>`)의 TASKS.md에는 아직 완료가 아니며 브랜치가 앞서거나 커밋 안 한 파일이 있음, 마지막 `judge: VERIFIED (<커밋>)` 줄의 커밋이 HEAD이거나 그 뒤로 그 기능의 progress.md만 바뀜. 아니면 판정 |

- pmx-run 5절에 `- <date> judge: <verdict> (<커밋>)`을 progress.md에 적는 줄을 더했다. 날짜로 시작하는 목록 줄만 판정으로 친다(결정 줄이 형식을 인용해도 세지 않음).
- 이 작업의 기록만 센다: verify 실행은 지금 브랜치의 것, progress.md의 검토·판정·디자인·Stop hook 줄은 마지막 승인 줄(`approved: intent and acceptance` 또는 `approved: acceptance (bug`) 뒤의 것. 이미 반영된 기능에 버그 작업을 더해도 앞 작업의 VERIFIED·검토·판정 기록으로 단계를 건너뛰지 않는다.
- 계산은 읽기만 한다(git은 `--no-optional-locks`).

## 이유

판정 줄을 HEAD와 맞춰 보면 작성자가 옛 커밋의 판정을 가져다 쓸 수 없고, pmx-run 6절이 판정 뒤 progress.md만 커밋하는 흐름은 그대로 반영으로 이어진다. base의 TASKS.md로 반영 여부를 보면 squash 머지 뒤에도 세션마다 "반영 대기"가 뜨지 않는다.

## 바꿀 때 비용

`scripts/lib/status.mjs`의 `taskStage`·`activeTask` 두 함수와 그 테스트(`scripts/test/resume-and-list.test.mjs`)만 바꾸면 된다. 기록 형식(progress.md 줄)이 바뀌면 같이 바꾼다.
