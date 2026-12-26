# nextjs-handoff 진행 기록

T-133: Next.js 서버 작업에 지침 안내.

- 2026-12-26 task: T-133
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: small — `scripts/lib/session.mjs`의 `handoff`가 고르는 폴더만 바뀜. 검사, hook, 데이터와 관계없음 (by 자율 작업)
- 2026-12-26 decision: 백엔드 스택이 `nextjs`이면 `docs/reference-code/frontend/nextjs/`를 안내함 — `be-feat` 스킬이 이미 그 폴더를 읽으라고 함 (by 자율 작업)
- 2026-12-26 decision: 지침이 없는 다른 스택 이름을 알리는 일은 하지 않음 — 이 작업이 말한 문제가 아니고, 직접 정한 스택 이름에는 지침이 없는 것이 정상임 (by 자율 작업)
- 2026-12-26 approved: acceptance (bug, 1 items) by 자율 작업
- 2026-12-26 red: 47fd8e4 `test: nextjs-handoff acceptance criteria` — 새 테스트 2개 가운데 완료 기준의 1개가 고치기 전 코드에서 실패(안내된 지침 폴더가 하나도 없음). 다른 하나는 한 번만 적기와 다른 스택을 지키는 테스트라 전후 모두 통과
- 2026-12-26 fix: `handoff`가 스택이 `nextjs`이면 영역과 관계없이 `docs/reference-code/frontend/nextjs/`를 적고, 같은 폴더는 한 번만 적음
- 2026-12-26 verify: 완료 기준 1개, `parallel-sessions.test.mjs` 23개와 관련 테스트 파일 7개(62개), `npm run check:docs`, `check:config`, `check:skills` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-26 확인 못 함: 실제 Next.js 프로젝트에서 새 터미널 세션을 열어 지침을 읽는 것(테스트는 가짜 터미널로 안내 파일만 봄)
- 2026-12-26 확인 못 함: Linux에서 새 테스트(macOS에서만 돌림, CI가 Linux에서 돌림)
- 2026-12-26 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-26 self-correct: nothing due
