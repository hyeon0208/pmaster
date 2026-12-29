# local-tasks 진행 기록

- 2026-12-28 task: T-240
- 2026-12-28 reviewers: 2-3 (by hyeonjun)
- 2026-12-28 decision: PR을 둘로 나눔(T-240 두 위치를 지원하는 코드, T-236 pmaster의 실제 기록 옮기기) (by hyeonjun)
- 2026-12-28 decision: 승인 기록은 명령으로 덧붙이기만 하고 직접 고치면 guard가 막음. scripts/land가 승인 줄을 PR 설명에 넣음. AI가 거짓 승인을 적는 것은 지금처럼 막지 못함(알고 받아들임) (by hyeonjun)
- 2026-12-28 review: plan 3 reviewers, 29 findings (22 fixed), 4 to the person, 2 kept as planned, 1 to T-237
- 2026-12-28 decision: 설정 키 없이 T-236에서 옛 방식의 코드와 예제의 목록까지 지움. 기록 형식의 버전을 적음. 질문 1, 3, 4, 5는 추천대로 (by hyeonjun)
- 2026-12-28 approved: intent and acceptance (10 items) by hyeonjun
- 2026-12-28 approved: implementation plan by hyeonjun
- 2026-12-28 approved: local-tasks-move intent and criteria (4 items, approved-criteria.json) by hyeonjun
- 2026-12-29 남은 일: 정식 코드 검토 3명은 시작만 했고 답을 못 받음(다시 시작) → 지적 고치기 → scripts/lib/records.mjs 2번째 줄의 T-235를 T-240으로(보호 파일) → 전체 테스트(frontend와 templates/frontend/nextjs에서 npm ci 먼저) → re-review 기록 → PR 글 → scripts/land --ci
