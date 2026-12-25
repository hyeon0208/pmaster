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
