# design-canvas 진행 기록

- 2026-12-28 task: T-205
- 2026-12-28 approval: 눌러 보는 시안과 캔버스 결정 3개 by hyeonjun ("추천대로")
- 2026-12-28 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-28 decision: 화면마다 HTML 파일 하나를 캔버스가 iframe으로 보여 주고, 설명과 흐름은 `index.html`의 JSON에 적음 — 의견 3개가 같음. Chrome의 `file://`에서 `postMessage`가 되는 것을 먼저 확인함. `sandbox`는 `file://`에서 스크립트를 막아 쓰지 않음 (by 자율 작업)
- 2026-12-28 decision: 캔버스의 틀은 `.claude/skills/design-sync/canvas/`에 하나만 둠 — 설치와 업데이트가 이미 이 폴더를 다루고, 이미 있는 프로젝트의 디자인 폴더에 파일이 생기지 않음. 의견 3개가 같음 (by 자율 작업)
- 2026-12-28 decision: 작업을 완료로 옮길 때 `apply` 명령이 새 시안을 지금 화면으로 바꾸고, 잊으면 `check:docs`가 실패함 — 코드와 같은 PR에 들어감. 의견 3개가 같음 (by 자율 작업)
- 2026-12-28 decision: 시안 파일 이름에 작업 번호를 넣자는 의견 2개는 받지 않음 — 한 화면의 새 시안은 하나이고, 같은 화면을 두 작업이 고치면 git 충돌로 드러나는 것이 맞음 (by 자율 작업)
- 2026-12-28 decision: 새 기능은 캔버스에만 그리고 옛 기능별 페이지는 그대로 둠. 디자인이 있는지는 함수 하나가 판단하고 상태, 승인 대기, 기획 검토가 함께 씀 — 의견 3개가 같음 (by 자율 작업)
- 2026-12-28 decision: 작은 기능은 이미 있는 화면만, 승인 줄 없이 지금 화면을 코드에 맞게 고치고 PR에 적음 — "머지가 승인"이라는 말은 빼자는 의견을 받음 (by 자율 작업)
- 2026-12-28 review: plan 2 reviewers, 14 findings (12 fixed)
- 2026-12-28 decision: `apply`는 그 작업의 디자인 승인 줄이 있어야 새 시안을 지금 화면으로 바꿈. 작은 기능이 승인 없이 고친 화면에는 그렇다고 보임 — 기획 검토의 지적 (by 자율 작업)
- 2026-12-28 approved: intent and acceptance (7 items) by 자율 작업
