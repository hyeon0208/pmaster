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
- 2026-12-26 red: 새 테스트 3개가 모두 `spawn E2BIG`으로 실패
- 2026-12-26 구현: `runClaude`가 글을 표준 입력으로 넘김. 가짜 `claude`가 글을 인자에서 읽던 테스트 파일 6개를 함께 고침(단언은 그대로). 완료 기준 3개와 그 파일들의 테스트 188개 통과, 가짜 `claude`를 쓰는 나머지 파일도 통과. `auto-without-protection`의 `main-ci-by-name` 하나는 함께 돌릴 때만 한 번 실패함(이미 적힌 T-169) (human interventions: 0, none)
- 2026-12-26 확인 못 함: 실제 `claude`가 긴 글을 표준 입력으로 받는 것, 특히 `--resume`·`--json-schema`와 함께. guard가 자율 작업 세션의 `claude` 실행을 막아, Claude Code 문서와 Anthropic의 claude-code-base-action을 근거로 함
- 2026-12-26 self-correct: nothing due
- 2026-12-26 1회차 검토(실행기): 작은 것 3건, 모두 맞음. 위키 문장을 고침. 자율 작업은 Claude 로그인 만료로 여기서 보류됐고, 사람이 이어 가라고 해 이 창에서 마무리함
- 2026-12-26 verify: 최신 main(8c8af04)에 리베이스함(`TASKS.md`만 충돌, 두 완료 줄을 모두 남김). 관련 테스트 파일 9개의 테스트 208개 통과
- 2026-12-26 verify: 실제 `claude`에 짧은 글을 표준 입력으로 줌. `--json-schema`와 함께, 그리고 그 세션을 `--resume`으로 이어 둘 다 맞는 구조화된 답을 받음. 위의 "확인 못 함" 가운데 긴 글만 남음
- 2026-12-26 re-review: CLEAR (content:e3996deee7c2)
