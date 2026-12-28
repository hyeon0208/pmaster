---
description: Read when you wonder why finished tasks are in TASKS-DONE.md, why a command moves the line, why a number in both files counts as open, or want to read only one of the two files.
---
# 0057 끝난 작업은 TASKS-DONE.md에 두고, 두 파일을 하나로 읽는다

- 날짜: 2026-12-29
- Status: accepted by 자율 작업 (not reviewed by a person). 끝난 작업을 다른 파일에 두고 지우지 않는 것은 사람이 정함
- 기능: `product/features/tasks-done/` (TASKS.md T-236)
- 0044의 "merge-base의 `TASKS.md`와 견준다"는 이제 두 파일을 말한다. 0044의 나머지는 그대로다

## 맥락

`TASKS.md`는 11만 자쯤이고 4분의 3이 끝난 작업이었다. 사람은 할 일을 찾으려면 끝난 것을 지나야 하고, AI는 작업마다 다 읽었다. 하지만 번호가 겹쳤는지, 앞 작업이 끝났는지는 끝난 작업을 알아야 판단한다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 줄을 명령이 옮김 | 큰 파일을 읽거나 고쳐 쓰지 않고, 줄을 잃지 않음 | 명령이 하나 늘어남 |
| AI가 두 파일을 손으로 고침 | 새로 만들 것이 없음 | 끝낼 때마다 8만 자 파일을 읽고, 옮기다 줄을 잃거나 바꿀 수 있음 |
| 머지된 뒤 실행기나 CI가 옮김 | AI가 할 일이 없음 | main에 바로 쓰는 길이 필요하고, 직접 하는 작업과 방법이 달라짐 |

끊긴 이동은 두 가지로 끝날 수 있다. 받는 파일을 먼저 쓰면 줄이 두 곳에 남고, 지우기를 먼저 하면 줄이 사라진다. 겹친 줄은 `scripts/verify`가 알리지만 사라진 줄은 아무도 모른다.

## 결정

- `node scripts/lib/task-done.mjs <작업>`이 줄과 그 아래 들여 쓴 설명을 `TASKS-DONE.md` 맨 위로 옮긴다. 받는 파일을 먼저 쓴다. `--undo`가 되돌린다.
- 작업 줄은 `task-records.mjs`의 `taskLinesFrom` 하나로 읽는다. `TASKS-DONE.md`의 줄은 모두 끝난 작업이고, `TASKS.md`의 Completed에 있는 줄도 그렇다. 같은 번호가 남은 작업으로도 있으면 끝나지 않은 것이다: 뒤 작업이 일찍 시작하는 것보다 기다리는 쪽이 낫다.
- 새 프로젝트의 양식에는 `## Completed`가 없다. 옛 자리에 계속 적는 프로젝트에는 알리지 않는다: 그대로 동작한다.

## 결과

- 함께 만든 작업은 `TASKS-DONE.md`의 맨 위에서 겹친다. 전에 `TASKS.md`의 Completed에서 겹치던 것과 같고, T-132에서 다룬다.
- 이 버전이 머지될 때 이미 돌던 자율 작업은 `TASKS.md`만 읽는다. 그 뒤에 줄 선 작업 가운데 앞에서 머지된 작업에 기대는 것은 빠질 수 있고, 다시 맡기면 된다.
