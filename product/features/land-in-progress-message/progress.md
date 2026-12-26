# land-in-progress-message 진행 기록

T-182: land가 진행 중인 작업 자신의 커밋 메시지를 씀.

- 2026-12-27 task: T-182
- 2026-12-27 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: small — `scripts/lib/land.mjs`의 메시지를 찾는 함수 하나만 바뀜. 보호 파일이지만 land의 검사와 판정은 그대로임 (by 자율 작업)
- 2026-12-27 decision: 이미 찾은 진행 중인 작업의 줄에서 `commit:`을 읽음 — 끝난 작업의 메시지를 읽는 방법과 같고, 번호를 글자로 다시 찾지 않아도 됨 (by 자율 작업)
- 2026-12-27 decision: 그 줄에 `commit:`이 없으면 찾지 못했다고 함 — 틀린 메시지보다 빈칸이 나음 (by 자율 작업)
- 2026-12-27 approved: acceptance (bug, 2 items) by 자율 작업
- 2026-12-27 red: 새 테스트 6개가 모두 고치기 전 코드에서 실패(다른 작업의 메시지를 보이거나 그 메시지로 커밋함)
- 2026-12-27 fix: `commitMessage`가 진행 중인 작업의 줄에서 `commit:`을 읽음. 그 번호가 적힌 줄을 다시 찾던 코드와 그것만 쓰던 `COMMIT_FIELD`는 없앰
- 2026-12-27 verify: 완료 기준 2개, `land.test.mjs`와 관련 테스트 파일 3개(모두 86개), `npm run check:docs`, `check:config` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-27 `npm run check:skills`는 이 컴퓨터에서 실패: 개인 플러그인(superpowers, caveman)의 스킬이 내장 스킬과 겹친다는 4건뿐이고 이 변경과 무관함
- 2026-12-27 확인 못 함: Linux에서 새 테스트(macOS에서만 돌림, CI가 Linux에서 돌림)
- 2026-12-27 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-27 self-correct: nothing due
