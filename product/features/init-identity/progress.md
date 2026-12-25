# init-identity 진행 기록

T-155: 새 프로젝트의 첫 커밋에 git이 지어낸 이름을 쓰지 않기 (자율 작업 FINAL-FIX: 최종 점검의 전체 검사 NOT VERIFIED).

- 2026-12-25 task: T-155
- 2026-12-25 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-25 size: small — `scripts/lib/install/install.mjs`의 함수 하나와 테스트, 문서만 바뀜 (by 자율 작업)
- 2026-12-25 decision: 원인은 `checkIdentity`가 명령을 실행한 저장소의 설정까지 읽는 것 — 최종 점검의 폴더에는 실행기가 이름을 그 저장소의 설정으로 적고(`copy.mjs`의 `keepSettings`), 이 worktree에는 전역 설정만 있어 같은 테스트가 3번 모두 통과함 (by 자율 작업)
- 2026-12-25 decision: 테스트가 아니라 pmx-init을 고침 — 새 저장소에는 그 이름이 쓰이지 않는 실제 버그임 (by 자율 작업)
- 2026-12-25 decision: 저장소의 값(`local`, `worktree`)만 빼고 나머지는 그대로 읽음 — 저장소 밖에서 읽으면 `includeIf "gitdir:…"`로 이름을 정한 사람이 거절당함 (by 자율 작업)
- 2026-12-25 approved: intent and acceptance (1 items) by 자율 작업
- 2026-12-25 approved: acceptance (bug, 1 items) by 자율 작업
