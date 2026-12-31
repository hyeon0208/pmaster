---
description: Read when you wonder why a task of autonomous work that was rebased onto a newer main is merged without a new review, when it is reviewed again after all, or want to change what counts as the same patch.
---
# 0071 main에 다시 맞춘 뒤 변경이 그대로면 검토를 다시 받지 않는다

- 날짜: 2026-12-31
- Status: accepted by hyeonjun
- 작업: TASKS.md T-241

## 맥락

함께 만든 작업은 하나씩 머지된다. 뒤의 작업은 새 main에 맞춘 뒤 CI와 검토를 처음부터 다시 받아, 내용이 그대로여도 시간과 사용량이 들었다.

## 선택지

| 정할 것 | 고른 것 | 고르지 않은 것과 까닭 |
|---|---|---|
| 다시 맞춘 뒤 | 변경이 그대로면 CI만 다시 받음 | 늘 다시 검토: 같은 글을 또 읽음 |
| "그대로" | `TASKS.md`와 `CHANGELOG.md`를 뺀 패치가 글자까지 같음 | `git patch-id`: 빈칸 차이를 보지 않음 |
| 위험한 작업 | 늘 다시 검토 | 함께 줄이기: 새 main과 만나 생기는 문제를 놓치면 피해가 큼 |
| 겹침을 리더가 풀었을 때 | 늘 다시 검토 | 패치만 견주기: 뺀 두 파일에 리더가 한 일을 아무도 보지 않음 |
| 재개한 뒤 | 다시 검토 | 기록에 남겨 이어 쓰기: 멈춘 사이 기록이 바뀔 수 있음 |

## 결과

- main이 같은 파일의 다른 곳을 바꾸면 패치의 줄 번호와 해시가 달라져 다시 검토한다. 이름이나 실행 권한만 바꾼 파일은 패치에 해시가 없어 그대로로 본다.
- 글자가 같아도 새 main의 다른 코드와 맞지 않을 수 있다. 그것은 CI만 본다.
- `TASKS.md`와 `CHANGELOG.md`에서 실행기가 규칙으로 합친 글은 다시 검토하지 않는다. 양쪽 줄이 다 있는지는 실행기가 확인한다.
- 실제 밤샘 실행에서는 보지 않았다.
