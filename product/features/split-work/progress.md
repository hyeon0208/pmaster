# split-work 진행 기록

- 2026-12-24 task: T-105
- 2026-12-24 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-24 읽은 문서: product/features/split-work/intent.md, product/PRODUCT.md, TASKS.md T-105·T-106, pmx-run·pmx-plan·pmx-review·pmx-tdd 스킬
- 2026-12-24 size: small — 바꾸는 파일 3개(`scripts/lib/session.mjs`, `pmx-plan`·`pmx-run` 스킬), 150줄 안쪽. GitHub는 읽기만 하고 검사·hook·머지 판정은 건드리지 않음
- 2026-12-24 decision: PR 목록은 새 명령 `scripts/pmx-session prs [작업...]`으로 냄. `results`에 넣지 않음 — 승인된 기획이 창을 연 기록이 아니라 TASKS.md와 열린 PR에서 읽으라고 함 (by 자율 작업)
- 2026-12-24 decision: PR과 작업은 브랜치 이름의 작업 번호로 잇고, 포크에서 온 PR은 순서에 넣지 않고 따로 알림 — 공개 저장소에서는 누구나 `feat/T-010-…`이라는 브랜치로 PR을 열 수 있어, 합칠 목록에 섞이면 사람이 잘못 합칠 수 있음 (by 자율 작업)
- 2026-12-24 decision: 기대던 PR이 머지됐는지는 GitHub에 물음 — 하나를 합친 직후에는 이 폴더의 TASKS.md가 아직 옛것임 (by 자율 작업)
- 2026-12-24 decision: 자동 머지를 켠 저장소에서는 나누기와 순서만 보여 주고 병렬을 묻지 않음 — 승인된 기획의 1단계 그대로 (by 자율 작업)
- 2026-12-24 decision: 큰 작업의 완료 기준은 문구를 바꾸지 않고 조각마다 나눠 옮기고, 큰 작업의 폴더에는 남기지 않음 — 남기면 모든 조각이 머지될 때까지 main의 검사가 실패함 (by 자율 작업)
- 2026-12-24 decision: 큰 작업의 폴더(intent, implementation)는 첫 조각과 함께 들어가고, 조각의 intent에 그 조각이 지킬 약속을 옮겨 적음 — 기획만 먼저 합치면 사람이 합칠 것이 하나 늘어남 (by 자율 작업)
- 2026-12-24 decision: 자율 작업의 리더는 맡은 작업을 나누지 않음 — 리더는 브랜치 하나만 가지며, 조각을 함께 돌리는 것은 T-106 (by 자율 작업)
- 2026-12-24 approved: intent and acceptance (6 items) by 자율 작업
- 2026-12-24 구현: `scripts/lib/session.mjs`(plan의 합치는 순서와 이유, 자동 머지일 때 하나씩, 새 명령 prs), `pmx-plan` 9a절(나누는 법), `pmx-run`의 나누기 절(묻는 법, PR 목록). 동작 문서 세 언어와 변경 기록을 함께 바꿈
- 2026-12-24 self-correct: nothing due
- 2026-12-24 확인 못 함: 실제 GitHub에서의 `scripts/pmx-session prs`(이 환경의 `gh`가 로그인되어 있지 않아 가짜 `gh`로만 확인, 필드 이름은 gh 2.87.3의 도움말과 대조)
- 2026-12-24 확인 못 함: 실제 대화에서 AI가 스킬대로 나누기를 보여 주고 묻는지(스킬 글만 테스트로 확인)
- 2026-12-24 확인 못 함: 전체 `scripts/verify`와 Linux에서의 실행(PR의 CI가 확인)
- 2026-12-24 확인 못 함: 동작 문서의 영어·중국어 글은 원어민이 보지 않음
