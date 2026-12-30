# 자율 작업의 판정, 머지, 재개의 기획서를 위키로(wiki-plans-auto-judge) intent

- 상태: 자율 작업이 정함 (2026-12-31, 사람 검토 없음)
- 계기: TASKS.md T-247. 나눈 표와 방법은 `product/features/wiki-finished-plans/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 "자율 작업은 무엇을 보고 머지하나", "막혔다고 하면 어떻게 되나", "꺼졌다 이어질 때 무엇을 믿나", "왜 이렇게 했나"를 위키에서 찾는다. 지금은 끝난 기능 14개의 기획서 36개에 흩어져 있다.
- 성공 기준: `acceptance.json` 3개. 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표: 옮기는 것, 옮기지 않는 것, 고치지 않은 빈틈을 적는 법은 T-143과 같다.
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 담는 것 |
|---|---|
| `architecture/autonomous-merge-gate.md`, `architecture/autonomous-resume.md`, `architecture/autonomous-judging.md`, `architecture/autonomous-sessions.md`, `architecture/autonomous-review.md` | 지금 동작은 이미 대부분 있음. 빠진 것과 원본 표시만 더함. `paths`는 그대로 |
| `decisions/autonomous-judging.md` (새로) | 판정, 머지, 재개에서 고른 것, 버린 것, 이유, 정한 쪽 |
| `lessons/autonomous-judging.md` (새로) | 겪은 일과 시험을 쓸 때 배운 것 |

- 원본의 모든 줄에 옮긴 곳이나 옮기지 않은 이유를 `moved.md`에 적는다. 원본은 커밋 ee95272a의 것이다.
- 지금 동작은 원본이 아니라 코드를 보고 적는다.

## 범위 밖
- 자율 작업의 동작과 승인된 완료 기준을 바꾸기(T-094는 사람이 정함)

## 용어
없음

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 결정과 배운 점을 `autonomous-work.md`에 더하지 않고 새 페이지로 둠 (추정): 한 쪽에 적으면 100줄을 넘고, 자율 작업의 다른 두 주제(T-246, T-248)도 그 페이지를 고침

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
