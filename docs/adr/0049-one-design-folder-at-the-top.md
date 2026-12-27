---
description: Read when you wonder why design pages are in design/ at the top and not inside a screen app, or why an older project keeps frontend/design/.
---
# 0049 디자인 페이지는 맨 위 `design/` 한 곳에 둔다

- 날짜: 2026-12-27
- Status: accepted by hyeonjun
- 기능: `product/features/app-folders/` (TASKS.md T-188, T-207)

## 맥락

디자인 페이지는 `frontend/design/`에 있었다. 화면 앱의 폴더가 `web/`이나 `mobile/`이 되고 둘 이상일 수 있어 자리를 다시 정해야 했다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 맨 위 `design/` 한 곳 | 웹과 모바일을 함께 만들어도 색, 글자, 버튼 같은 공통 모양이 한 곳에 있음 | 앱의 코드와 떨어져 있음 |
| 화면 앱마다 `design/` | 코드 옆에 있음 | 공통 모양이 앱마다 나뉨. 한 기능의 디자인을 어느 앱에 둘지 골라야 함 |

## 결정

- 프로젝트마다 디자인 폴더는 하나다. `frontend/design/`이 있으면 그것, 없으면 `design/`이다. 이 판단은 `scripts/lib/apps.mjs`의 `designFolder`에만 둔다.
- 이미 있는 프로젝트의 페이지는 옮기지 않는다.

## 결과

- 바꾸는 비용: 프로젝트마다 페이지를 옮기고 스킬을 고쳐야 한다.
- 두 폴더가 모두 없고 `apps`도 없는 프로젝트는 전처럼 `frontend/design/`으로 본다(자율 작업이 정함). 업데이트만으로 위키 목차가 바뀌지 않게 한다.
