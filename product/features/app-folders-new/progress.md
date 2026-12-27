# app-folders-new progress

- 2026-12-27 task: T-207
- 2026-12-27 risky: 만들어지는 프로젝트의 검사와 CI의 모양이 바뀜
- 2026-12-27 approved: intent and acceptance (3 items) by hyeonjun
- 2026-12-27 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 decision: 다시 기획하지 않고 기획 검토도 다시 하지 않음 — 사람이 "승인된 기획을 그대로 쓰고 다시 기획하지 마"라고 했고, 기획 검토는 3명이 끝냄(`../app-folders/cross-review.md`) (by 자율 작업)
- 2026-12-27 decision: 업데이트는 프로젝트를 보고 옛 구조와 새 구조를 가름. `apps` 목록이 있으면 화면 앱의 `path`를, 없으면 옛 이름 `frontend/`를 씀. 디자인 규칙은 `frontend/design/`이 있거나 설치 기록에 있으면 그 자리 — 기록의 모양을 바꾸지 않아도 되고, 검토자 3명의 의견이 같음 (by 자율 작업)
- 2026-12-27 decision: 만들어질 폴더는 "구성" 질문의 설명 상자에 보여 줌 — 고르기 전에 비교할 수 있음. 검토자 3명의 의견이 같음 (by 자율 작업)
- 2026-12-27 decision: 완료 기준의 "서버만 만들면 design/이 없음"은 설정 화면과 `/pmx-start`가 쓰는 `design: none`으로 봄. 답 파일에 화면 없이 `design: ai`를 적거나 `design`을 빼면(기본값 `ai`) 맨 위 `design/`이 생김 — 답 파일을 그대로 받기로 한 `no-design-question`의 결정과 지금 테스트를 따름. 검토자 3명의 의견이 같음 (by 자율 작업)
