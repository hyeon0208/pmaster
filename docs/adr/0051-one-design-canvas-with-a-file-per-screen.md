---
description: Read when you wonder why the design canvas is one page with a file per screen in iframes, why its frame lives in the design-sync skill, or why older design pages were not moved.
---
# 0051 디자인은 서비스 전체의 캔버스 하나에 그리고, 화면마다 파일을 둔다

- 날짜: 2026-12-28
- Status: 캔버스가 하나인 것은 accepted by hyeonjun. 파일의 모양과 틀의 자리는 accepted by 자율 작업 (not reviewed by a person)
- 기능: `product/features/design-canvas/` (TASKS.md T-205)

## 맥락

디자인 페이지가 기능마다 따로 있어, 사용자가 어디서 어디로 가는지와 지금 서비스가 어떤 모습인지 한눈에 볼 수 없었다. 인터넷 없이 파일로 바로 열려야 하고 새 라이브러리를 넣지 않는다.

## 선택지

| 선택지 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 화면마다 HTML 파일, 캔버스가 iframe으로 보여 줌 | 고친 화면만 diff에 보임. 진짜 폭으로 그려져 웹과 모바일을 한 파일로 봄. CSS가 섞이지 않음 | 파일끼리 직접 읽지 못해 메시지로 주고받음 |
| 모든 화면을 한 파일에 글자열로 | 파일 하나로 끝남 | 화면 하나를 고쳐도 diff가 크고 화면의 폭을 흉내 내야 함 |

| 틀의 자리 | 좋은 점 | 나쁜 점 |
|---|---|---|
| 디자인 스킬의 폴더 | 이미 설치하고 업데이트하는 폴더. 프로젝트의 디자인 폴더에 파일이 생기지 않음 | 디자인 폴더만 떼어 보내면 열리지 않음 |
| 디자인 폴더 | 떼어 보낼 수 있음 | 설치기, 연결, 업데이트를 모두 고쳐야 함 |

## 결정

- 캔버스는 디자인 폴더의 `index.html` 하나다. 화면과 흐름은 거기에만 적고, 화면은 `screens/`에 하나씩 둔다.
- 틀은 `.claude/skills/design-sync/canvas/`에만 둔다.
- 새 기능은 캔버스에만 그린다. 이미 있는 기능별 페이지는 옮기지 않는다.

## 결과

- 바꾸는 비용: 화면 파일은 보통의 HTML이라 그대로 쓸 수 있다. 목록의 모양을 바꾸면 프로젝트마다 `index.html`을 고쳐야 한다.
- 이미 있던 프로젝트의 캔버스는 처음에 서비스 전체가 아니다.
