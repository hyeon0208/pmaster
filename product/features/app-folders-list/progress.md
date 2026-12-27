# app-folders-list progress

- 2026-12-27 task: T-188
- 2026-12-27 risky: 검사와 확인문 감시(`scripts/lib/verify/`, `scripts/lib/audit/`)를 고쳐 머지 판정에 영향을 줌
- 2026-12-27 approved: intent and acceptance (4 items) by hyeonjun
- 2026-12-27 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 decision: 다시 기획하지 않고 기획 검토도 다시 하지 않음 — 사람이 "승인된 기획을 그대로 쓰고 다시 기획하지 마"라고 했고, 기획 검토는 3명이 끝냄(`../app-folders/cross-review.md`) (by 자율 작업)
- 2026-12-27 decision: 디자인 폴더가 하나도 없고 `apps`도 없는 프로젝트는 `design/`이 아니라 `frontend/design/`으로 봄 — 기획의 "없으면 `design/`"을 그대로 쓰면 업데이트만으로 옛 프로젝트의 위키 목차가 틀린 것이 되어 문서 검사가 실패함 (by 자율 작업)
- 2026-12-27 decision: 목록의 모양이 틀리면 `check:config`만이 아니라 `scripts/verify`도 늘 실패 — `check:config` 명령이 없는 프로젝트에서 검사가 조용히 빠지지 않게 함 (by 자율 작업)
- 2026-12-27 decision: 업데이트가 `apps`가 있는 설정에 `stack`을 다시 넣지 않음 — 넣으면 둘 다 있어 검사가 실패함 (by 자율 작업)
- 2026-12-27 확인 못 함: 실제 Docker로 `scripts/dev-up`이 `web` 서비스를 띄우는 것(가짜 `docker`로 포트 점검만 봄)
- 2026-12-27 확인 못 함: `apps`를 적은 실제 프로젝트에서 자율 작업과 검토를 돌리는 것(임시 프로젝트의 테스트로만 봄)
- 2026-12-27 app-folders-list: `scripts/lib/apps.mjs`와 그것을 읽는 검사, 검토, 스크립트, 스킬을 만듦. 완료 기준 4개의 테스트 통과, 전체 `scripts/verify`는 실행기가 함 (human interventions: 0, none)
