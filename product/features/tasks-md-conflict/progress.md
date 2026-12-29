# tasks-md-conflict 진행 기록

- 2026-12-30 task: T-132
- 2026-12-30 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-30 risky: 머지할 커밋의 내용을 실행기가 직접 바꿈
- 2026-12-30 읽은 문서: product/PRODUCT.md, docs/wiki/architecture/의 autonomous-parallel·merge-gate·runner·judging·review·handover·resume·sessions·start, docs/wiki/policy/autonomous-merge.md, product/features/split-work-run/(acceptance, progress), docs/experts/planner.md, pmx-run·pmx-plan·pmx-review·pmx-tdd 스킬
- 2026-12-30 인터뷰 생략: 누가 쓰는지, 왜, 성공이 T-132에 적혀 있음
- 2026-12-30 size: 작지 않음 — 머지를 정하는 실행기를 바꾸고 보고서의 글도 바뀜
- 2026-12-30 decision: 겹친 파일이 `TASKS.md`와 `CHANGELOG.md`뿐이면 실행기가 좁은 규칙으로 풀고, 하나라도 맞지 않으면 리더에게 줌 — 의견 셋 일치. 모르면 지금과 같아 잃는 것이 없음 (by 자율 작업)
- 2026-12-30 decision: 브랜치가 다른 작업의 줄도 바꿨으면 main이 그 번호를 건드리지 않았을 때 풀고, 번호를 없앴으면 리더에게 줌 — 의견 셋 일치 (by 자율 작업)
- 2026-12-30 decision: 푸는 코드와 따로 둔 확인이 끝난 결과를 원래의 두 변경과 견줌 — 의견 셋 일치. CI는 사라진 줄이나 옛 글로 돌아간 줄을 잡지 못함 (by 자율 작업)
- 2026-12-30 decision: 로그와 보고서의 작업 내역에 한 줄로 알리고 검토자에게 따로 알리지 않음 — 의견 셋 일치. 검토자는 새 커밋을 처음부터 봄 (by 자율 작업)
- 2026-12-30 decision: 앞줄이 main에서 다른 구역으로 갔으면 같은 구역의 더 앞줄 뒤에 놓음 — 의견 하나는 리더에게 주자고 했으나, 작업 목록의 끝에 새 작업을 더할 때마다 걸리고 구역은 확인이 따로 봄 (by 자율 작업)
- 2026-12-30 decision: 검토를 다시 하지 않는 것(②)은 하지 않고 `TASKS.md`에 사람이 정할 작업으로 남김 — 승인된 완료 기준이 바뀜 (by 자율 작업)
- 2026-12-30 review: plan 2 reviewers, 15 findings (14 fixed)
- 2026-12-30 확인: 이 저장소의 최근 커밋으로 초안 규칙을 돌려 봄. `TASKS.md`는 79번 가운데 68번 풀리고 확인에 걸린 것은 없음. `CHANGELOG.md`는 실제로 겹치는 25번 가운데 23번 풀림. main의 실제 결과와 다른 것은 두 작업의 위아래 순서와 빈 줄뿐임
- 2026-12-30 approved: intent and acceptance (5 items) by 자율 작업
- 2026-12-30 red: 새 테스트가 실패함을 봄. `no-second-session`은 겹침을 리더에게 세 번 물은 뒤 보류됨, 나머지 넷은 `record-conflict.mjs`가 없음
