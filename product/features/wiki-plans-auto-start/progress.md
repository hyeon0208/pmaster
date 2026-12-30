# wiki-plans-auto-start 진행 기록

T-246: 끝난 기획서 옮기기, 자율 작업의 시작, 맡기기, 보고.

- 2026-12-31 task: T-246 (other)
- 2026-12-31 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-31 size: small — 문서와 테스트 한 파일뿐이고, 지우는 문서는 git 기록에 남음. 방법은 T-143에서 이미 정함
- 2026-12-31 decision: 원본을 줄마다 다시 쓰지 않고 지금 쓸모 있는 것만 코드를 보고 씀. 나머지는 이유를 `moved.md`에 적음 — T-143의 방법 (by 자율 작업)
- 2026-12-31 decision: 보고서, 알림, 글의 언어를 새 페이지 `docs/wiki/architecture/autonomous-report.md`로 모음 — 두 페이지에 나뉘어 있었고 시작 페이지가 너무 김 (by 자율 작업)
- 2026-12-31 decision: 결정과 배운 점은 `docs/wiki/decisions/autonomous-start.md`와 `docs/wiki/lessons/autonomous-start.md`에 둠 — 판정과 재개를 따로 둔 것과 같음 (by 자율 작업)
- 2026-12-31 decision: 남은 지적을 작업 목록에 적는 규칙은 `docs/wiki/architecture/review.md`에 둠 — 사람이 돌리는 리뷰에도 쓰이는 `pmx-review`의 규칙임 (by 자율 작업)
- 2026-12-31 decision: 새 결정 기록을 만들지 않음 — 0018, 0033, 0050에 없는 결정은 결정 페이지에 적음 (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-31 compare: 75fe38f0 원본 35개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것: 빠짐 12, 틀림 12, 고치지 않은 빈틈의 꼴 1(전부터 있던 문장). 고친 뒤 다시 봄: 빠짐 5, 틀림 0. 옮긴 표의 남은 줄까지 모두 봄: 빠짐 7, 틀림 0. 그것도 고친 뒤 마지막 결과: missing 0, wrong 0, open gaps shown 0
- 2026-12-31 wiki: docs/wiki/architecture/autonomous-report.md, docs/wiki/decisions/autonomous-start.md, docs/wiki/lessons/autonomous-start.md, docs/wiki/architecture/autonomous-start.md, docs/wiki/architecture/autonomous-handover.md, docs/wiki/architecture/autonomous-merge-gate.md, docs/wiki/architecture/autonomous-judging.md, docs/wiki/architecture/autonomous-parallel.md, docs/wiki/architecture/autonomous-review.md, docs/wiki/architecture/autonomous-runner.md, docs/wiki/architecture/autonomous-sessions.md, docs/wiki/architecture/github-setup.md, docs/wiki/architecture/review.md, docs/wiki/features/autonomous-work.md, docs/wiki/decisions/autonomous-work.md, docs/wiki/decisions/review.md, docs/wiki/lessons/autonomous-work.md, docs/wiki/lessons/review.md
- 2026-12-31 self-correct: nothing due
- 2026-12-31 확인: 완료 기준 3개, 끝 상태에서 위키·작업 목록·옮긴 기능을 읽는 시험 파일 65개(1195개 모두 통과), `npm run check:docs`와 `check:config`
- 2026-12-31 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
- 2026-12-31 rebase: d3427c9b(T-262) 위로 옮김. 겹친 것은 세션 페이지의 `원본:` 줄과 TASKS.md의 완료 줄이고 둘 다 남김. 보고서 페이지에 로그인이 끊겨 멈춘 때의 할 일을 한 줄 더함. 다시 돌린 것은 완료 기준, 문서와 작업 목록과 세션의 시험, `check:docs`, `check:config`
