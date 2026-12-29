# local-review-real 진행 기록

T-117: 사람이 돌리는 리뷰와 push 전 비밀 값 검사.

- 2026-12-29 task: T-117
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: 작지 않음 — 비밀 값 검사와 검토 글을 만드는 코드, 곧 무엇을 막는 코드를 바꿈 (by 자율 작업)
- 2026-12-29 읽은 문서: TASKS.md T-117·T-082·T-087, product/PRODUCT.md, docs/adr/0023, docs/wiki/architecture/autonomous-judging.md, docs/wiki/architecture/autonomous-review.md, pmx-run·pmx-plan·pmx-review 스킬
- 2026-12-29 인터뷰 생략: 무엇을 지킬지와 정할 것이 T-117에 적혀 있음
- 2026-12-29 review: plan 2 reviewers, 16 findings (14 fixed)
- 2026-12-29 decision: 비밀 값 검사는 부를 때마다 임시 git 폴더에서 읽음 — 의견 셋 일치. 상태를 하나씩 막으면 다음 것이 남고 알림은 지나치기 쉬움 (by 자율 작업)
- 2026-12-29 decision: 리뷰는 사람의 작업 폴더에서 옵션을 모두 적은 git으로 읽고, 무엇을 뺄지는 비교하는 커밋의 규칙만 따름 — 의견 셋 일치. 임시 저장소에 담으면 줄바꿈 변환·git-lfs·sparse checkout에서 새로 실패함 (by 자율 작업)
- 2026-12-29 decision: 다 싣지 못한 파일은 `givenOf`로 자르고 이름을 알림. 비밀 값 검사는 자르기 전 글로 함 — 의견 셋 일치 (by 자율 작업)
- 2026-12-29 decision: 커밋과 작업 폴더가 다른 파일은 이름만 알리고 막지 않음. 작업 폴더에 변경이 없는데 커밋에만 있으면 오류 — 의견 셋 일치, 뒤의 것은 검토자가 냄 (by 자율 작업)
- 2026-12-29 decision: NUL 바이트가 섞인 파일의 비밀 값 검사는 그대로 두고 한계를 위키에 적음 — 의견 셋 일치. 오탐을 재지 않고 모든 프로젝트의 커밋과 CI를 막을 수 없음 (by 자율 작업)
- 2026-12-29 decision: 커밋하지 않은 gitleaks 규칙은 이름만 알림 — 의견 셋 일치. 막으면 오탐을 고치는 사람이 막힘 (by 자율 작업)
- 2026-12-29 approved: acceptance (bug, 4 items) by 자율 작업
- 2026-12-29 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-29 red: 네 항목 모두 고치기 전 코드에서 단언으로 실패함 (테스트 14개 가운데 12개 실패). 통과한 둘은 고친 뒤에도 그대로여야 하는 동작(잘리는 부분의 비밀 값, 커밋이 없는 브랜치)
