# wiki-plans-auto-judge 진행 기록

T-247: 끝난 기획서 옮기기, 자율 작업의 판정, 머지, 재개.

- 2026-12-31 task: T-247 (other)
- 2026-12-31 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-31 size: small — 문서와 테스트 한 파일뿐이고, 지우는 문서는 git 기록에 남음. 방법은 T-143에서 이미 정함
- 2026-12-31 decision: 원본을 줄마다 다시 쓰지 않고 지금 쓸모 있는 것만 코드를 보고 씀. 나머지는 이유를 `moved.md`에 적음 — T-143의 방법 (by 자율 작업)
- 2026-12-31 decision: 지금 동작은 있는 페이지 다섯에 더하고, 결정과 배운 점만 새 페이지로 만듦 — 이미 있는 내용을 두 번 적지 않음 (by 자율 작업)
- 2026-12-31 decision: 새 결정 기록을 만들지 않음 — 0020에 없는 결정은 `docs/wiki/decisions/autonomous-judging.md`에 적음 (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-31 compare: ee95272a 원본 36개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것: 빠짐 7, 틀림 7, 고치지 않은 빈틈의 꼴 0. 모두 고친 뒤 다시 봄: 빠짐 3, 틀림 3. 그것도 고친 뒤 마지막 결과: missing 0, wrong 0, open gaps shown 0
- 2026-12-31 wiki: docs/wiki/decisions/autonomous-judging.md, docs/wiki/lessons/autonomous-judging.md, docs/wiki/architecture/autonomous-merge-gate.md, docs/wiki/architecture/autonomous-judging.md, docs/wiki/architecture/autonomous-resume.md, docs/wiki/architecture/autonomous-sessions.md, docs/wiki/architecture/autonomous-review.md, docs/wiki/decisions/autonomous-work.md, docs/wiki/lessons/autonomous-work.md
- 2026-12-31 self-correct: nothing due
- 2026-12-31 확인: 완료 기준 3개, 끝 상태에서 위키·문서·docs guard·작업 목록과 옮긴 기능을 읽는 시험 300개, 원본을 지우기 전에 위키나 작업 목록을 읽는 시험 파일 63개(1063개 중 1061개 통과, 나머지 둘은 그때 아직 하지 않은 대조 기록과 원본 지우기를 보는 것이고 지금은 통과), `npm run check:docs`와 `check:config`
- 2026-12-31 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
- 2026-12-31 남긴 것: `product/features/failed-checks-report/questions.md`가 지운 기획서 하나를 이름으로 부름. T-246이 옮기고 지울 기획서라 그대로 둠
