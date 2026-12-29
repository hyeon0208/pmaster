# wiki-finished-plans 진행 기록

T-143: pmaster 위키 ③ 끝난 기능의 기획서. 주제 11개로 나누고 첫 주제를 옮김.

- 2026-12-30 task: T-143 (other)
- 2026-12-30 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-30 size: 작지 않음 — 문서와 테스트뿐이지만 기능 10개의 기획서를 지움
- 2026-12-30 decision: 끝난 기능 150개를 주제 11개로 나누고 작업과 PR을 따로 둠. 이 작업은 첫 주제(명령 막기와 보호 파일)만 옮김 — 승인된 기획이고, 한 번에 대조할 원본이 작아야 빠뜨리지 않음. 의견 셋 일치 (by 자율 작업)
- 2026-12-30 decision: 지금도 쓸모 있는 것을 다시 쓰고, 옮기지 않는 것은 이유를 `moved.md`에 적음 — 옛 문장을 그대로 옮기면 지금과 다른 말이 섞임. 의견 셋 일치 (by 자율 작업)
- 2026-12-30 decision: 고치지 않은 guard의 빈틈은 종류만 적음 — 위키 규칙. 의견 셋 일치 (by 자율 작업)
- 2026-12-30 decision: 이번 실행에는 다음 주제 2개(T-243, T-244)만 더함 — 한 실행에 3개까지라 꼭 필요한 고침을 위해 하나를 남김. 위험 의견 (by 자율 작업)
- 2026-12-30 decision: `readable-code`는 `fullstack`처럼 T-108 뒤로 미룸 — 승인된 기획이 그때까지 남긴다고 함 (by 자율 작업)
- 2026-12-30 review: plan 2 reviewers, 14 findings (13 fixed). 하나는 받지 않음: 원본을 지우지 않는 방법(사람이 승인한 기획과 다름)
- 2026-12-30 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-30 decision: `moved.md`의 줄 범위는 그대로 두고 내용 칸을 중립으로 적음 — 줄마다 옮긴 곳을 대는 것이 완료 기준이고, 원본과 결정 기록은 git에 이미 있음 (by 자율 작업)
- 2026-12-30 compare: 976190bd 의 원본 27개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것: 빠짐 17, 틀림 17, 고치지 않은 빈틈을 가리키는 말 4(두 검토자가 겹쳐 찾은 것 포함). 고친 뒤 다시 대조해 새로 틀린 것 1을 고침. 마지막 대조: missing 0, wrong 0, open gaps shown 0
- 2026-12-30 wiki: docs/wiki/architecture/guard-commands.md, docs/wiki/architecture/guard-deploys-and-patches.md, docs/wiki/architecture/script-entry-points.md, docs/wiki/architecture/protected-approval.md, docs/wiki/decisions/guard.md, docs/wiki/lessons/guard.md, docs/adr/0062-patches-and-deploys-read-as-the-tool-reads-them.md
- 2026-12-30 self-correct: nothing due
- 2026-12-30 확인: 완료 기준 4개, 위키·문서·작업 목록·CODEOWNERS·docs guard 시험, guard와 entry-points 시험, `npm run check:docs`와 `check:config`, 페이지에 적은 명령의 예 45개쯤을 판정 함수에 글로 넣어 봄
- 2026-12-30 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
- 2026-12-30 확인 못 함: 페이지에 적은 배포 도구와 패키지 관리자의 명령을 실제로 실행한 결과
- 2026-12-30 iteration 1: CI 실패. 원인: 새 시험 파일이 `temp-dir.mjs`를 불러오지 않아 모든 시험 파일을 보는 `every-test-loads-temp-dir`가 실패함. 불러오게 고침. `auto-handover-work/queue-next`의 시간 초과는 그 결과임: 시험 전체가 실패하면 그 결과를 다시 쓰지 않고(`main.mjs`의 `suite`) 완료 기준을 하나씩 돌리는데, 이 기준은 혼자 돌면 600초를 넘음(T-242에 이미 있음). 확인: `verify-temp-cleanup` 10개, `exact-test-names` 36개, `ci-in-parts` 20개, 완료 기준 4개 통과
