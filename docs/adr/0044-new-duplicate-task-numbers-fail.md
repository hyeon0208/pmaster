---
description: Read when you wonder why verify fails on a task number used twice only when this change made it so, why scripts/land --ci looks at TASKS.md merged with the latest base, or want every duplicate to fail.
---
# 0044 새로 겹친 작업 번호만 실패시키고, 전부터 있던 것은 알린다

- 날짜: 2026-12-26
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/task-number-twice/` (TASKS.md T-086)

## 맥락

서로 다른 브랜치가 같은 번호를 새 작업에 붙인 채 main에 두 번 들어갔다(T-076, T-161). 번호로 작업을 찾는 곳은 번호 하나에 작업 하나라고 보므로, 한 작업이 사라지거나 끝난 것으로 읽힌다. 연결된 프로젝트의 `TASKS.md`에도 이미 겹친 번호가 있을 수 있다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 이 변경이 늘린 겹침만 실패 | 겹치게 한 변경이 멈추고, 상관없는 변경은 막히지 않음 | main에 이미 있는 겹침은 알림으로만 남음 |
| 모든 겹침을 실패 | 겹친 채로 남을 수 없음 | main에 하나 들어가면 모든 PR이 막히고, 이미 겹친 프로젝트는 업데이트 직후 막힘 |
| 언제나 알리기만 | 막히는 일이 없음 | 지금처럼 겹친 채 들어감 |

## 결정

- `scripts/verify`는 번호마다 줄 수를 merge-base의 `TASKS.md`와 견준다. 늘어서 두 줄 이상이면 실패, 전부터 두 줄 이상이면 `note`다. 같은 작업이 두 칸에 있는 것도 똑같이 본다.
- `scripts/land --ci`는 최신 기준 브랜치와 합친 `TASKS.md`를 같은 함수로 보고, 새로 겹치거나 전부터 겹친 번호의 작업을 끝낼 때 거절한다. 여기서 막지 않으면 겹친 작업이 이미 합쳐진 것으로 빠져 다시 보기 기록 없이 PR이 열린다.

## 결과

- PR의 CI는 main과 합친 커밋을 검사하므로, 먼저 머지된 쪽과 겹치면 나중 PR이 실패한다.
- 검사가 끝난 뒤 다른 PR이 먼저 머지되면 겹친 채 들어갈 수 있다(TASKS.md T-181). 그런 일이 되풀이되면 모든 겹침을 실패시키기보다 머지 직전에 한 번 더 본다.
