# wiki-plans-auto-git 진행 기록

T-248: 끝난 기획서 옮기기, 자율 작업의 git, 세션, 함께 만들기.

- 2026-12-31 task: T-248 (other)
- 2026-12-31 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-31 size: small — 문서와 테스트 한 파일뿐이고, 지우는 문서는 git 기록에 남음. 방법은 T-143에서 이미 정함
- 2026-12-31 decision: 원본을 줄마다 다시 쓰지 않고 지금 쓸모 있는 것만 코드를 보고 씀. 나머지는 이유를 `moved.md`에 적음 — T-143의 방법 (by 자율 작업)
- 2026-12-31 decision: 큰 작업을 나누는 `scripts/pmx-session`을 새 페이지 `docs/wiki/architecture/split-work.md`에 적음 — 설명하는 페이지가 없었고, 자율 작업을 쓰지 않는 사람도 씀 (by 자율 작업)
- 2026-12-31 decision: 결정과 배운 점은 `docs/wiki/decisions/autonomous-git.md`와 `docs/wiki/lessons/autonomous-git.md`에 둠 — 판정과 재개, 시작과 보고를 따로 둔 것과 같음 (by 자율 작업)
- 2026-12-31 decision: 새 결정 기록을 만들지 않음 — 0023, 0027, 0032, 0041, 0063에 없는 결정은 결정 페이지에 적음 (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-31 compare: 30693d4a 원본 22개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것: 빠짐 11, 틀림 11(하나는 둘이 함께 찾음), 고치지 않은 빈틈의 꼴 1. 고친 뒤 다시 봄: 빠짐 3, 틀림 1. 그것도 고친 뒤 다시 봄: 틀림 1. 고친 뒤 마지막 결과: missing 0, wrong 0, open gaps shown 0
- 2026-12-31 wiki: docs/adr/0027-one-runner-several-leaders.md, docs/wiki/architecture/autonomous-judging.md, docs/wiki/architecture/autonomous-merge-gate.md, docs/wiki/architecture/autonomous-parallel.md, docs/wiki/architecture/autonomous-resume.md, docs/wiki/architecture/autonomous-sessions.md, docs/wiki/architecture/comparison-base.md, docs/wiki/architecture/split-work.md, docs/wiki/architecture/status-and-resume.md, docs/wiki/architecture/subscribed-codex.md, docs/wiki/decisions/autonomous-git.md, docs/wiki/decisions/autonomous-work.md, docs/wiki/lessons/autonomous-git.md, docs/wiki/lessons/autonomous-work.md
- 2026-12-31 self-correct: nothing due
- 2026-12-31 확인: 완료 기준 3개, 위키·작업 목록·옮긴 기능을 읽는 시험 파일 75개(1544개 모두 통과. 위키를 읽지 않는 38개 파일은 원본을 지우기 전에 시작함), `npm run check:docs`와 `check:config`
- 2026-12-31 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
