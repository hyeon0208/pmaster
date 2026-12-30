# 검토와 검토자의 기획서를 위키로(wiki-plans-review) intent

- 상태: 자율 작업이 정함 (2026-12-30, 사람 검토 없음)
- 계기: TASKS.md T-244. 나눈 표와 방법은 `product/features/wiki-finished-plans/intent.md`, 큰 그림은 `product/features/service-wiki/intent.md`(hyeonjun 승인, 2026-12-25)

## 한 장 요약
- 무엇·누구: pmaster를 고치는 사람과 AI가 "리뷰는 누가 몇 명이 무엇을 보나", "내 Codex는 언제 쓰이나", "검토자의 답은 언제 세나", "왜 이렇게 했나"를 위키에서 찾는다. 지금은 끝난 기능 16개의 기획서 30개에 흩어져 있다.
- 성공 기준: `acceptance.json` 3개. 만든 쪽이 아닌 검토자가 대조한 뒤에만 원본을 지운다.
- 결정표: 옮기는 것, 옮기지 않는 것, 고치지 않은 빈틈을 적는 법은 T-143과 같다.
- AI가 혼자 정한 것: 아래 절
- ⚠ 되돌리기 어려운 결정: 없음

## 무엇

| 페이지 (`docs/wiki/`) | 담는 것 | `paths` (`scripts/lib/`) |
|---|---|---|
| `architecture/review.md` (새로) | 사람이 돌리는 `scripts/review`: 단계, 인원, 관점과 자리, 의견을 처리하는 법, 기록 | `review/main.mjs`, `review/lineup.mjs` |
| `architecture/subscribed-codex.md` (새로) | 구독 중인 Codex를 검토자로 쓰는 법: 묻는 때, 답을 저장하는 곳, 보내지 않는 것 | `review/subscription.mjs`, `cross-review.mjs` |
| `architecture/autonomous-review.md`, `architecture/autonomous-judging.md`, `architecture/autonomous-resume.md`, `architecture/autonomous-sessions.md` | 이미 대부분 있음. 빠진 것과 원본 표시만 더함 | 그대로 |
| `decisions/review.md`, `lessons/review.md` (새로) | 고른 것과 버린 것, 겪은 일 | 없음 |

- 원본의 모든 줄에 옮긴 곳이나 옮기지 않은 이유를 `moved.md`에 적는다. 원본은 커밋 62378134의 것이다.
- 지금 동작은 원본이 아니라 코드를 보고 적는다.

## 범위 밖
- 리뷰와 검토자의 동작을 바꾸기
- 실제 Codex로 확인한 내용에 맞춰 위키의 말을 고치기(T-111)

## 용어
없음

## AI가 혼자 정한 것
<!-- pmx:ai-assumptions -->
- 사람이 돌리는 리뷰와 자율 작업의 검토를 다른 페이지로 둠 (추정): 자율 작업 쪽은 이미 페이지가 있고, 고치는 코드가 다름
- 구독 중인 Codex를 따로 둠 (추정): 무엇이 밖으로 나가는지는 따로 찾는 물음이고, 한 쪽에 적으면 100줄을 넘음

## ⚠ 되돌리기 어려운 결정
<!-- pmx:hard-decisions -->
없음 (지운 문서는 git 기록에서 되살릴 수 있음)
