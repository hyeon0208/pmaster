# leftover-tasks-red-tests 진행 기록

T-235: 자율 작업 20261228-120537의 최종 점검에서 나온 문제(FINAL-FIX). T-234 뒤로 테스트 셋이 실패함.

- 2026-12-29 task: T-235
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: small — 테스트 파일 셋만 바뀌고 검사와 실행기의 동작은 그대로임
- 2026-12-29 decision: 테스트가 찾는 문장을 지금의 문장에 맞춤 — `progress.md`가 더해진 문장이 더 엄격하고, 되돌리면 T-234가 정한 것이 없어짐 (by 자율 작업)
- 2026-12-29 decision: 같은 점검에서 실패한 `deps-update`의 시간 제한도 함께 늘림 — 바쁠 때 실패하면 전체 검사가 다시 통과하지 못함. 멈춘 설치가 스스로 끝나는 시간도 같이 늘어나 끊지 못한 설치는 그대로 잡힘 (by 자율 작업)
- 2026-12-29 approved: acceptance (bug, 2 items) by 자율 작업
- 2026-12-29 red: 두 기준의 명령이 모두 실패함(테스트 셋)
- 2026-12-29 구현: 테스트가 찾는 문장에 `progress.md`를 더하고, `leftover-tasks.test.mjs`가 `tempDir`을 쓰고, `LIFE_MS`를 40초로 늘림
- 2026-12-29 확인: `git`이 1.2초씩 늦게 뜨게 하면 `deps-update`가 고치기 전에는 실패하고(24.7초, 제한 16초) 고친 뒤에는 통과함. 설치를 끊지 않게 한 사본에서는 고친 뒤에도 실패함(42.2초, 제한 36초)
- 2026-12-29 verify: 두 기준의 테스트와 바뀐 것의 테스트 파일 다섯(88개), `npm run check:docs`, `npm run check:config`, `scripts/audit-run` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-29 self-correct: nothing due
