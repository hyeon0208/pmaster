# land-finished-message 진행 기록

T-151: land가 끝난 작업의 커밋 메시지 찾기.

- 2026-12-26 task: T-151
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: small — `scripts/lib/land.mjs`의 메시지를 찾는 함수 하나만 바뀜. 보호 파일이지만 land의 검사와 판정은 그대로임 (by 자율 작업)
- 2026-12-26 decision: 스테이지된 것 대신 마지막 커밋의 `TASKS.md`와 지금 파일을 견줌 — 두 모드에서 규칙 하나로 되고, `git.autoCommit`이 true면 둘이 같음 (by 자율 작업)
- 2026-12-26 decision: 이번에 끝난 작업의 줄만 봄 — 후속 작업을 `Planned`에 적는 일이 흔하고, 하지 않은 작업의 메시지를 쓰면 틀린 커밋이 됨 (by 자율 작업)
- 2026-12-26 decision: 끝난 작업이 둘 이상이면 전처럼 찾지 못했다고 함 — 틀린 메시지보다 빈칸이 나음 (by 자율 작업)
- 2026-12-26 approved: acceptance (bug, 2 items) by 자율 작업
- 2026-12-26 red: 새 테스트 7개 가운데 완료 기준의 4개가 고치기 전 코드에서 실패(메시지가 `<commit message>`이거나 land가 메시지가 없다고 거절함). 나머지 3개는 짐작하지 않는 것을 지키는 테스트라 전후 모두 통과
