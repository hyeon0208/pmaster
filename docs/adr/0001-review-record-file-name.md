---
description: Read when you wonder why reviews are still recorded in cross-review.md, or want to rename it.
---
# 0001 리뷰 기록 파일 이름은 cross-review.md 그대로 둔다

- 날짜: 2026-12-15
- Status: accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/review-unify/` (intent의 되돌리기 어려운 결정 1)

## 맥락

리뷰를 `pmx-review` 하나로 묶으면서(기획 승인 전·구현 뒤, 검토자 1~5명, Claude 대신) 기록 파일 이름을 그대로 둘지 `review.md`로 바꿀지 정해야 했다. 이미 pmaster를 쓰는 프로젝트의 기능 폴더에는 `cross-review.md`가 있고, 비밀값 검사(`scripts/lib/cross-review.mjs`의 `neverSent`)는 이 이름의 파일을 외부 검토자에게 보내지 않는다(검토자가 서로의 의견을 보지 않게).

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| `cross-review.md` 그대로 | 이미 있는 기록과 이어진다. 보내지 않는 파일 규칙을 바꾸지 않는다 | 외부 모델이 없어도 이름에 "cross"가 남는다 |
| `review.md`로 바꾸기 | 이름이 하는 일과 맞다 | 옛 기록과 새 기록이 두 파일로 갈린다. 보내지 않는 파일 규칙을 두 이름으로 늘려야 하고, 하나를 빠뜨리면 다른 검토자의 의견이 외부로 나간다 |

## 결정

`cross-review.md` 그대로 둔다. `scripts/review`는 실행마다 `## Review (<plan|code>) <날짜> <시각> <slug>` 절을 덧붙인다(지난 기록을 덮지 않음).

## 이유

intent의 추천과 같고, 되돌리기 쉬운 쪽이다. 나중에 이름을 바꿀 때는 `neverSent` 규칙과 두 스킬, `scripts/review`를 함께 바꾸고 새 기록을 쓴다.
