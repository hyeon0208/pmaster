# wiki-plans-review 진행 기록

T-244: 끝난 기획서 옮기기, 검토와 검토자.

- 2026-12-30 task: T-244 (other)
- 2026-12-30 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-30 size: small — 문서와 테스트 한 파일뿐이고, 지우는 문서는 git 기록에 남음. 방법은 T-143에서 이미 정함
- 2026-12-30 decision: 원본을 줄마다 다시 쓰지 않고 지금 쓸모 있는 것만 코드를 보고 씀. 나머지는 이유를 `moved.md`에 적음 — T-143의 방법 (by 자율 작업)
- 2026-12-30 decision: 사람이 돌리는 리뷰와 구독 중인 Codex만 새 페이지로 만들고, 자율 작업의 검토는 있는 페이지에 더함 — 이미 있는 내용을 두 번 적지 않음 (by 자율 작업)
- 2026-12-30 decision: 새 결정 기록을 만들지 않음 — 있는 기록(0001, 0002, 0021, 0022, 0047, 0067)에 없는 결정은 `docs/wiki/decisions/review.md`에 적음 (by 자율 작업)
- 2026-12-30 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-30 compare: 62378134 원본 30개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것: 빠짐 19, 틀림 12, 고치지 않은 빈틈의 꼴 2. 모두 고친 뒤 다시 봄: 빠짐 1, 틀림 2. 그것도 고친 뒤 마지막 결과: missing 0, wrong 0, open gaps shown 0
- 2026-12-30 wiki: docs/wiki/architecture/review.md, docs/wiki/architecture/subscribed-codex.md, docs/wiki/architecture/autonomous-review.md, docs/wiki/architecture/autonomous-judging.md, docs/wiki/architecture/autonomous-resume.md, docs/wiki/architecture/autonomous-sessions.md, docs/wiki/decisions/review.md, docs/wiki/decisions/autonomous-work.md, docs/wiki/lessons/review.md
- 2026-12-30 self-correct: nothing due
- 2026-12-30 확인: 완료 기준 3개, 위키·문서·docs guard·작업 목록과 옮긴 기능을 읽는 시험 343개, `npm run check:docs`와 `check:config`
- 2026-12-30 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
