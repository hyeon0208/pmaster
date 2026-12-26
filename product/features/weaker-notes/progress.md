# weaker-notes 진행 기록

T-159: 느슨해진 점 세 가지를 변경 기록에 적기.

- 2026-12-26 task: T-159
- 2026-12-26 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: small — 테스트와 문서를 빼면 바뀌는 파일이 없고 되돌리기 쉬움
- 2026-12-26 읽은 문서: docs/wiki/architecture/의 pmx-update·pmx-update-safety·autonomous-start·autonomous-merge-gate, docs/wiki/policy/autonomous-merge.md, docs/adr/0033, product/PRODUCT.md, pmx-run·pmx-plan·verify 스킬
- 2026-12-26 인터뷰 생략: 무엇이 왜 문제인지 TASKS.md T-159에 적혀 있음
- 2026-12-26 decision: 테스트의 가짜 릴리스는 실제 변경 기록에서 `Unreleased`만 지우지 않고 통째로 자기 것을 씀 — 릴리스 때 제목이 바뀌어도 테스트가 그대로임 (by 자율 작업)
- 2026-12-26 decision: 기존 T-144 항목은 두고 `WEAKER` 세 줄을 `Unreleased` 맨 위에 따로 적음 — v2.1.0과 같은 모양이고, 미리보기는 줄마다 하나씩 보임 (by 자율 작업)
- 2026-12-26 approved: intent and acceptance (2 items) by 자율 작업
- 2026-12-26 approved: acceptance (bug, 2 items) by 자율 작업
- 2026-12-26 red: 새 테스트 2개가 실패함(가짜 릴리스에 실제 변경 기록의 항목이 있음, 미리보기에 세 줄이 없음)
- 2026-12-26 구현: 가짜 릴리스가 자기 변경 기록을 쓰고, `Unreleased`에 `WEAKER` 세 줄을 적음. 완료 기준 2개와 `pmx-update-helpers.mjs`를 쓰는 테스트 파일 전부의 테스트 92개 통과 (human interventions: 0, none)
- 2026-12-26 self-correct: nothing due
