# wiki-plans-verify 진행 기록

T-243: 끝난 기획서 옮기기, 완료 판정과 테스트 세기.

- 2026-12-30 task: T-243 (other)
- 2026-12-30 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-30 size: small — 문서와 테스트 한 파일뿐이고, 지우는 문서는 git 기록에 남음. 방법은 T-143에서 이미 정함
- 2026-12-30 decision: 원본을 줄마다 다시 쓰지 않고 지금 쓸모 있는 것만 코드를 보고 씀. 나머지는 이유를 `moved.md`에 적음 — T-143의 방법 (by 자율 작업)
- 2026-12-30 decision: 완료 기준을 셋으로 하고 `links-follow`를 `plans-in-wiki`에 묶음 — 가리키는 문서가 지금 없어 혼자서는 구현 전에 통과함 (by 자율 작업)
- 2026-12-30 decision: 새 결정 기록을 만들지 않음 — 있는 기록(0004, 0015, 0016, 0019, 0044, 0055, 0057, 0064)에 없는 결정은 `docs/wiki/decisions/verify.md`에 적음 (by 자율 작업)
- 2026-12-30 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-30 compare: 4c45bbb2 의 원본 36개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것: 빠짐 9, 틀림 14, 고치지 않은 빈틈을 가리키는 말 3(두 검토자가 겹쳐 찾은 것 포함). 고친 뒤 다시 대조해 틀린 문장 2개를 더 고쳤고, 그중 하나는 검토자가 마지막에 준 글 그대로 다시 고침. 마지막 결과: missing 0, wrong 0, open gaps shown 0
- 2026-12-30 wiki: docs/wiki/architecture/verify.md, docs/wiki/architecture/comparison-base.md, docs/wiki/architecture/test-counting.md, docs/wiki/architecture/check-commands.md, docs/wiki/architecture/stop-hook.md, docs/wiki/architecture/test-reports.md, docs/wiki/architecture/autonomous-sessions.md, docs/wiki/decisions/verify.md, docs/wiki/decisions/autonomous-work.md, docs/wiki/lessons/verify.md
- 2026-12-30 self-correct: nothing due
- 2026-12-30 확인: 완료 기준 3개, 위키·문서·docs guard·작업 목록·임시 폴더 시험 209개, `npm run check:docs`와 `check:config`
- 2026-12-30 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
