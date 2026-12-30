# 자율 작업의 시작, 맡기기, 보고의 기획서를 위키로(wiki-plans-auto-start) intent

- 상태: 자율 작업이 정함 (2026-12-31, 사람 검토 없음)
- 계기: TASKS.md T-246. 나눈 표와 방법은 `product/features/wiki-finished-plans/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 "무엇이 시작 승인인가", "말로 맡기면 어느 작업이 들어가나", "보고서에는 무엇이 어디까지 실리나", "왜 이렇게 했나"를 위키에서 찾는다. 지금은 끝난 기능 17개의 기획서 35개에 흩어져 있고, 보고서를 설명하는 페이지가 따로 없다.
- 성공 기준: `acceptance.json` 3개. 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표: 옮기는 것, 옮기지 않는 것, 고치지 않은 빈틈을 적는 법은 T-143과 같다.
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 담는 것 | `paths` |
|---|---|---|
| `architecture/autonomous-report.md` (새로) | 끝을 알리기, 보고서의 차례와 길이, 공개 이슈에 싣지 않는 것, 글의 언어. `autonomous-start.md`와 `autonomous-sessions.md`에 있던 것을 옮기고 링크함 | `report.mjs`, `notify.mjs`, `watch.mjs`, `text.mjs`, `check-logs.mjs`, `ci.mjs`, `copy.mjs` 등 |
| `architecture/autonomous-start.md`, `architecture/autonomous-handover.md`, `architecture/autonomous-merge-gate.md`, `architecture/autonomous-judging.md`, `architecture/autonomous-review.md`, `architecture/review.md` | 빠진 것과 원본 표시만 더함 | 그대로 |
| `decisions/autonomous-start.md` (새로) | 고른 것, 버린 것, 이유, 정한 쪽 | 없음 |
| `lessons/autonomous-start.md` (새로) | 겪은 일, 시험을 쓸 때 배운 것 | 없음 |

- 원본의 모든 줄에 옮긴 곳이나 옮기지 않은 이유를 `moved.md`에 적는다. 원본은 커밋 75fe38f0의 것이다.
- 지금 동작은 원본이 아니라 코드를 보고 적는다.
- `next-start-same-moment`에는 기획서가 없다. 남는 `progress.md`에서 정한 것과 배운 것만 옮긴다.

## 범위 밖
- 시작, 맡기기, 보고서의 동작을 바꾸기

## 용어
없음

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 보고서와 알림을 새 페이지로 나눔 (추정): `autonomous-start.md`가 이미 148줄이고, 보고서를 고치는 사람은 승인 규칙을 읽을 필요가 없음
- 결정과 배운 점을 `decisions/autonomous-work.md`에 더하지 않고 새 페이지로 둠 (추정): 판정과 재개도 따로 있음
- 남은 작업을 적는 규칙(`leftover-tasks`)은 리뷰 페이지에 둠 (추정): 규칙이 `pmx-review`의 것이고 사람이 돌리는 리뷰에도 쓰임

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
