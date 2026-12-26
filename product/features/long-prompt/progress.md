# long-prompt 진행 기록

T-127: 아주 긴 글도 세션에 전달하기.

- 2026-12-26 task: T-127
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: small — 코드 파일 하나(`scripts/lib/auto/claude.mjs`)의 몇 줄이고, 무엇을 검토하고 언제 머지하는지는 그대로이며 되돌리기 쉬움
- 2026-12-26 읽은 문서: docs/wiki/architecture/의 autonomous-sessions·autonomous-review·autonomous-merge-gate·autonomous-judging·autonomous-runner, pmx-run·pmx-plan·verify 스킬, Claude Code 문서(headless, CLI reference), claude-code-base-action v0.0.63의 run-claude.ts
- 2026-12-26 인터뷰 생략: 무엇이 왜 문제인지 TASKS.md T-127에 적혀 있음
- 2026-12-26 decision: 글을 길이와 상관없이 늘 표준 입력으로 넘김 — 제한이 컴퓨터마다 달라 "긴 글만"은 짐작이 필요하고, 넘기는 방법이 하나면 모든 세션이 그것을 씀 (by 자율 작업)
- 2026-12-26 decision: claude가 글을 다 읽지 않고 끝나 생기는 쓰기 오류는 무시함 — 까닭은 claude의 출력과 종료 코드에 있고, 무시하지 않으면 실행기가 죽음 (by 자율 작업)
- 2026-12-26 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-26 approved: acceptance (bug, 3 items) by 자율 작업
