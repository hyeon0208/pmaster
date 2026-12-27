# frozen-settings-writable 진행 기록

T-113: 고정 검사 폴더의 설정 파일을 쓸 수 있게 하기.

- 2026-12-27 task: T-113
- 2026-12-27 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: 작지 않음 — 고치는 코드는 두 줄이지만 머지를 정하는 고정 검사의 폴더에 고정 설정을 넣는 곳임 (by 자율 작업)
- 2026-12-27 decision: 있던 것을 `rmSync`(`recursive`, `force`)로 지우고 고정 설정의 내용만 새로 씀 — 권한을 물려받지 않고, 브랜치가 둔 링크를 따라가지 않고, 그 자리가 비었거나 폴더여도 됨. 의견 셋 일치 (by 자율 작업)
- 2026-12-27 decision: `CHANGELOG.md`에 `WEAKER`로 적지 않음 — 검사가 보는 내용과 통과 조건이 그대로이고, 읽기 전용은 같은 사용자의 코드가 지금도 풀 수 있음. 실수로 덮어쓴 것이 EACCES로 드러나던 효과는 잃음(CI와 같아짐). 의견 셋 일치 (by 자율 작업)
- 2026-12-27 review: plan 1 reviewers, 4 findings (3 fixed)
- 2026-12-27 approved: intent and acceptance (1 items) by 자율 작업
- 2026-12-27 approved: acceptance (bug, 1 items) by 자율 작업
- 2026-12-27 red: 새 테스트 2개가 고치기 전 코드에서 실패함. 검사할 폴더의 설정에 소유자 쓰기 권한이 없고, 고쳐 쓰기와 복사해 고치기가 모두 EACCES
