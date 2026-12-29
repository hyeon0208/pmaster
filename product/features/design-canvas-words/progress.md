# design-canvas-words 진행 기록

T-222: 새 프로젝트를 만드는 화면과 `/pmx-start`가 디자인 단계를 디자인 캔버스라고 말하게 하기.

- 2026-12-29 task: T-222
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: small — 테스트와 문서를 빼면 파일 3개의 문구 몇 줄이고 되돌리기 쉬움
- 2026-12-29 design: 새 화면이 없고 터미널 화면의 문구만 바뀜
- 2026-12-29 decision: 이름은 문서와 `scripts/lib/design-canvas.mjs`가 이미 쓰는 디자인 캔버스, design canvas, 设计画布로 함 — 한 가지를 한 이름으로 부름 (by 자율 작업)
- 2026-12-29 decision: `design` 값 `ai`와 만들어지는 파일은 그대로 둠 — 이미 있는 답 파일이 그대로 동작해야 함 (by 자율 작업)
- 2026-12-29 approved: intent and acceptance (2 items) by 자율 작업
- 2026-12-29 approved: acceptance (bug, 2 items) by 자율 작업
- 2026-12-29 red: 새 테스트 2개가 옛 문구에서 실패함(한국어 화면의 `design/` 줄, 스킬의 `design/` 설명)
- 2026-12-29 구현: 문구를 세 언어의 화면, 답의 이름, 스킬에서 바꿈. 완료 기준 2개와 설치 화면을 보는 테스트 파일 5개(테스트 58개), `check:docs`·`check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음, PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-29 self-correct: nothing due
- 2026-12-29 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
