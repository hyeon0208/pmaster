# fetch-advice-in-session 진행 기록

T-167: 자율 작업 세션에 맞지 않는 fetch 안내 고치기.

- 2026-12-27 task: T-167
- 2026-12-27 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: small 아님 — 코드는 몇 줄이지만 hook(guard)을 바꿈. 그래서 decide와 기획 검토를 함
- 2026-12-27 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-167로 말할 수 있음 (by 자율 작업)
- 2026-12-27 decision: 세션의 글은 "실행기가 main을 받아 오니 지금 있는 origin/main으로 계속"이라고 말함 — 의견 3명 모두 같음. "into this session"은 정확하지 않다는 지적에 따라 뺌 (by 자율 작업)
- 2026-12-27 decision: 세션은 `PMX_AUTO_RUN`으로 알아보고 글을 고르는 데만 씀 — 의견 3명 모두 같고 guard의 다른 곳과 같음 (by 자율 작업)
- 2026-12-27 decision: 그냥 `git fetch origin`은 guard가 막지 않음 — 의견 3명 모두 같고, origin이 이 컴퓨터의 폴더면 되는 명령임 (by 자율 작업)
- 2026-12-27 review: plan 1 reviewers, 4 findings (4 fixed)
- 2026-12-27 approved: intent and acceptance (1 items) by 자율 작업
- 2026-12-27 approved: acceptance (bug, 1 items) by 자율 작업
- 2026-12-27 red: 새 테스트가 고치기 전 코드에서 실패(세션에도 `git fetch origin`을 권함)
- 2026-12-27 구현: `scripts/lib/guard.mjs`의 `movesTracking`이 `PMX_AUTO_RUN`에 따라 글의 뒷부분만 고름. 막는 판단은 그대로. 완료 기준 통과
- 2026-12-27 확인: guard를 쓰는 테스트 파일 18개(테스트 372개) 가운데 371개 통과. `main-ci-by-name: main's CI has not passed …` 하나는 컴퓨터가 바쁠 때 실패했고 혼자 다시 돌리니 통과. T-169에 적힌 증상과 같음(T-2가 머지되지 않음). 그 테스트는 바꾼 글을 쓰지 않음
- 2026-12-27 확인: `check:docs`, `check:config`, `check:skills` 통과
- 2026-12-27 확인 못 함: 실제 밤샘 실행의 세션이 새 글을 읽고 다른 길을 찾지 않는지
- 2026-12-27 확인 못 함: 전체 `scripts/verify`와 전체 테스트는 돌리지 않음(PR의 CI가 돌림)
- 2026-12-27 self-correct: nothing due
