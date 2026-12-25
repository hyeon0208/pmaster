# red-nested-packages 진행 기록

T-153: 깊은 폴더의 패키지도 이어 주기.

- 2026-12-26 task: T-153
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-153과 잰 결과로 말할 수 있음 (by 자율 작업)
- 2026-12-26 잰 것: Next.js 16.4.6의 `next build`는 링크된 `node_modules`를 깊은 폴더와 바로 아래 폴더에서 모두 거절하고(1로 끝남), 복사본에서는 됨. vitest와 eslint는 링크로도 됨. 복사는 542MB에 약 4초(APFS clone)
- 2026-12-26 review: plan 1 reviewers, 9 findings (7 fixed)
- 2026-12-26 의견: `scripts/pmx-auto decide`의 의견 셋이 모두 240초 안에 답하지 않음. 도구의 안내대로 더 작고 되돌리기 쉬운 쪽을 고름
- 2026-12-26 decision: 꺼낸 코드의 모든 폴더를 따라가 이어 줌 — 자리를 정해 두면 새 자리마다 같은 문제가 남 (by 자율 작업)
- 2026-12-26 decision: `next`가 있는 `node_modules`는 어느 깊이든 복사하고 나머지는 링크 — 링크는 `next build`가 거절함. 명령에 폴더 이름이 있을 때만 복사하면 스크립트를 거친 것을 놓침 (by 자율 작업)
- 2026-12-26 decision: 알아보지 못한 두 문구만 도구 문제 목록에 더함 — 폴더로 판정하면 관계없는 폴더가 막음. 경고로 알리기는 T-163 (by 자율 작업)
- 2026-12-26 decision: 복사가 실패하면 기준을 돌리지 않고 INCONCLUSIVE — 반쪽 설치의 실패는 뜻이 없음 (by 자율 작업)
- 2026-12-26 decision: lockfile이 달라도 지금 설치된 것을 씀 — 전과 같음. 막으면 패키지를 더하는 작업은 끝낼 수 없음 (by 자율 작업)
- 2026-12-26 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-26 approved: acceptance (bug, 3 items) by 자율 작업
