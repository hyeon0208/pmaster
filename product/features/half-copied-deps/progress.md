# half-copied-deps 진행 기록

T-098: 덜 복사된 node_modules 잡기.

- 2026-12-26 task: T-098
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: small — `scripts/worktree-deps` 하나에서 복사하는 부분 몇 줄만 바뀜. 보호 파일이지만 검사나 hook이 아니라 의존성을 준비하는 스크립트임 (by 자율 작업)
- 2026-12-26 decision: 실패한 `cp`가 남긴 `node_modules`를 바로 지움 — 복사는 `node_modules`가 없던 폴더에만 하므로 남의 것을 지우지 않고, 덮어쓰기와 달리 앞의 것이 섞이지 않음 (by 자율 작업)
- 2026-12-26 decision: 마지막 `cp`가 실패했을 때도 지움 — 남기면 다음 실행이 설치된 것으로 봄. 남는다고 기대하는 테스트는 `npm ci`의 것뿐임 (by 자율 작업)
- 2026-12-26 decision: 지우지 못하면 다음 `cp`를 하지 않고 실패로 끝냄 — 그 안에 복사하면 같은 문제가 남 (by 자율 작업)
- 2026-12-26 approved: intent and acceptance (2 items) by 자율 작업
- 2026-12-26 approved: acceptance (bug, 2 items) by 자율 작업
- 2026-12-26 red: `test: half-copied-deps acceptance criteria` — 새 테스트 4개가 고치기 전 코드에서 모두 실패(2개는 `node_modules/node_modules`, 1개는 지우지 못한 폴더 안에 복사, 1개는 덜 복사된 폴더가 남음)
- 2026-12-26 fix: `scripts/worktree-deps`의 `copy`가 `cp`를 하나 돌리고, 실패하면 남은 `node_modules`를 바로 지움. 남아 있으면 다음 `cp`를 하지 않음. 종료 코드는 그대로 넘겨 제한 시간에 끊긴 것(124)은 전처럼 말함
- 2026-12-26 verify: 완료 기준 2개, 이 스크립트를 쓰는 테스트 파일 5개(56개)와 `folder-needs` 13개, `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-26 확인 못 함: Linux에서 새 테스트(macOS에서만 돌림, CI가 Linux에서 돌림)
- 2026-12-26 확인 못 함: 디스크가 가득 차거나 원본이 복사 중에 바뀌어 실제 `cp`가 중간에 실패하는 경우(가짜 `cp`로만 확인)
- 2026-12-26 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-26 self-correct: nothing due
