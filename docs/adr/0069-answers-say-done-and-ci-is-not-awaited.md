---
description: Read when you wonder why a last answer starts with three lines, why the window does not wait for CI after a pull request opens, why nobody is asked for the number of reviewers, or why a session start asks GitHub for failed pull requests.
---
# 0069 마지막 답은 끝났는지부터 말하고, 창에서 CI를 기다리지 않는다

- 날짜: 2026-12-31
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/answer-first-lines/` (TASKS.md T-261)

## 맥락

일이 끝났는지, 창을 닫아도 되는지를 사람이 다시 묻는 일이 잦았다. PR을 연 뒤 CI가 끝날 때까지 도는 창과, 작업을 시작할 때마다 나오는 검토자 수 질문도 사람을 붙잡았다.

아래 표의 "사람"은 이 작업을 맡긴 사람이 2026-12-31에 정한 것이다. "AI"는 자율 작업이 정했고 사람이 검토하지 않았다.

## 선택지

| 정할 것 | 고른 것 | 고르지 않은 것과 까닭 | 정한 쪽 |
|---|---|---|---|
| 마지막 답의 처음 | 상태, 하실 일, 이 창의 세 줄. 커밋하지 않은 변경이나 도는 명령이 있으면 닫아도 된다고 쓰지 않음 | | 사람 |
| PR을 연 뒤 | CI가 시작됐고 충돌이 없는지만 보고 "기다립니다"로 마침. CI가 통과해야 끝이라는 규칙은 그대로 | CI가 끝날 때까지 기다리기: 창이 묶임 | 사람 |
| 검토자 수 | 기본값으로 시작해 한 줄로 알림. 말로 정하면 그 수 | 작업마다 묻기 | 사람 |
| 실패를 알게 하는 법 | 세션 시작 요약에 CI가 실패한 내 PR 한 줄 | | 사람 |
| 세 줄을 쓰는 답 | 일을 마치거나 멈추는 답 | 모든 답: 늘 붙으면 읽지 않게 됨 | AI |
| 세 줄을 지키게 하는 법 | 매 입력의 안내와 pmx-run 8절 | Stop hook이 답을 보고 막기: 멈출 때마다 답을 다시 쓰게 됨 | AI |
| GitHub에 묻는 때 | 세션을 새로 열거나 이어 열 때마다, 5초에 끊음 | 결과를 저장해 두기: 이미 고친 PR을 실패라고 함 | AI |
| 보이는 PR | CI가 실패한 것만 | 충돌이나 머지 대기도 보이기: 줄이 길어지고, 한 번 묻는 것으로는 충돌을 놓칠 수 있음 | AI |
| 자율 작업 | 세 줄도 실패한 PR도 넣지 않음. 도는 실행의 브랜치는 다른 창에서도 뺌 | `auto/` 전체를 빼기: 앞 실행의 실패가 숨음 | AI |
| 묻지 않은 검토자 수의 기록 | `reviewers: default (by pmx-run)` | 사람 이름: 하지 않은 승인이 남음 | AI |

지금 동작은 [작업 목록과 이어 하기](../wiki/architecture/status-and-resume.md)와 [리뷰](../wiki/architecture/review.md)에 있다.

## 결과

- PR이 열려 있는 동안 CI가 실패해도 창은 말하지 않는다. 다음 세션을 열 때나 GitHub의 알림으로 안다.
- `gh`가 없거나 답이 늦으면 아무 말이 없다. 줄이 없다고 PR이 모두 괜찮은 것은 아니다.
- 안내만으로 부족해 첫 세 줄이 자주 빠지면 막는 검사를 다시 본다.
