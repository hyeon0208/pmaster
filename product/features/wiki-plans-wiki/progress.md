# wiki-plans-wiki 진행 기록

T-252: 끝난 기획서 옮기기, 서비스 위키 자신(마지막).

- 2026-12-31 task: T-252 (other)
- 2026-12-31 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-31 size: small — 문서와 테스트뿐이고 동작은 그대로임. 지우는 문서는 git 기록에 남고, 방법은 T-143에서 이미 정함
- 2026-12-31 decision: 원본을 줄마다 다시 쓰지 않고 지금 쓸모 있는 것만 코드를 보고 씀. 나머지는 이유를 `moved.md`에 적음 — T-143의 방법 (by 자율 작업)
- 2026-12-31 decision: 새 페이지 4개(위키의 구조, 묻고 채우는 법, 결정, 배운 점)를 만들고 나머지는 있는 페이지에 더함 — 위키 자신을 설명하는 페이지가 없었음 (by 자율 작업)
- 2026-12-31 decision: 끝난 기획서를 옮기는 방법을 위키 페이지로 남기고, 그 시험을 고치기 전에 읽게 함 — 옮길 기획서가 아직 있는데 방법을 적은 기획서는 지움 (by 자율 작업)
- 2026-12-31 decision: 새 결정 기록을 만들지 않음 — 0030, 0031, 0061, 0065, 0066에 없는 결정은 결정 페이지에 적음 (by 자율 작업)
- 2026-12-31 decision: `fullstack`, `readable-code`, `scripts-folders`의 기획서는 남김 — T-107과 T-108이 끝나지 않았고 승인된 기획이 그때까지 남긴다고 함 (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-31 compare: 51a81996 원본 37개를 만들지 않은 검토자 2명이 나눠 줄마다 새 페이지, 코드, 결정 기록과 대조함. 첫 대조에서 찾은 것(둘이 겹쳐 찾은 것 포함): 빠짐 24(작은 이유와 규칙, 버린 방법, 옮기는 방법의 세부), 틀림 21(정한 쪽, 이름을 댄 자리), 고친 페이지에 전부터 있던 자세한 빈틈 1. 고친 뒤 다시 봄: 틀림 2. 그것도 고친 뒤 마지막 결과: missing 0, wrong 0, open gaps shown 0
- 2026-12-31 decision: 남은 기획서는 작업 하나(T-267)로 적음 — T-252 뒤에는 이 일을 적은 열린 작업이 없어, 끝난 기능 10개의 옛 동작이 계속 검색에 나옴 (by 자율 작업)
- 2026-12-31 wiki: docs/adr/0030-wiki-by-kind-of-page.md, docs/adr/0031-raw-documents-stay-out-of-git.md, docs/adr/0061-usage-docs-apart-from-the-service-wiki.md, docs/adr/0065-finished-tasks-record-their-wiki-pages.md, docs/adr/0066-wiki-check-counts-and-ai-compares.md, docs/wiki/architecture/docs-guard.md, docs/wiki/architecture/pmx-update.md, docs/wiki/architecture/service-wiki.md, docs/wiki/architecture/task-end-record.md, docs/wiki/architecture/wiki-check.md, docs/wiki/architecture/wiki-filing.md, docs/wiki/decisions/service-wiki.md, docs/wiki/lessons/service-wiki.md
- 2026-12-31 self-correct: nothing due
- 2026-12-31 확인: 완료 기준 3개와, 위키·결정 기록·작업 목록과 이어진 시험 파일 68개(시험 1223개, 원본을 지운 뒤에 돌림)가 모두 통과함. `npm run check:docs`, `check:config`, `wiki-record.mjs`도 통과함
- 2026-12-31 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
- 2026-12-31 decision: 남은 기획서 작업의 번호를 T-267로 바꾸고 `after-compaction`을 더함 — main에 맞추니 처음 붙인 번호를 다른 작업이 쓰고 있었고, 그 기능도 끝나 기획서가 남아 있음 (by 자율 작업)
