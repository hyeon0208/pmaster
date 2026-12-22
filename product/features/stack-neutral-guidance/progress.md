# stack-neutral-guidance progress

- 2026-12-23 task: T-064
- 2026-12-23 reviewers: 1-5 (by hyeonjun)
- 2026-12-23 브랜치는 origin/docs/T-071-ai-docs-english(#93, 병합 전) 위에 만듦(작업 지시). #93이 병합될 때까지 PR을 열지 않음
- 2026-12-23 review: plan 2 reviewers, 14 findings (12 fixed)
- 2026-12-23 작업 지시 by hyeonjun: 상위 기획(승인 2026-12-22)의 3번과 5번의 스킬 모순 3개만, 검토자 1-5
- 2026-12-23 사람 승인 대기: 이 작업의 기획과 완료 기준 4개를 사람이 아직 보지 않음. 승인하면 `approved: intent and acceptance (4 items) by <사람>` 줄을 더함
- 2026-12-23 red: 새 테스트 4개 실패 확인
- 2026-12-23 보호 파일: `.claude/skills/`는 사람이 넣어야 함. 구현을 .pmaster/corrections/T-064/check.patch로 남기고 임시 사본에서 시험함
- 2026-12-23 상위 성공 기준 4번: 이 변경으로 만든 새 Spring 프로젝트에서 하위 에이전트가 `be-feat`를 따라 `GET /api/v1/server-time`을 만듦. 참고 문서를 읽고 `./gradlew test --tests <전체 이름>`(구현 전 실패, 뒤 통과), `-PupdateOpenApi`, `npm run api:types`, `./gradlew test --no-daemon`(16개 통과), `npm run check`(통과)를 골라 씀. 시험 뒤에 고친 글(폴더와 `cd` 안내 등)로는 다시 돌리지 않음
- 2026-12-23 review: code 3 reviewers, 16 findings (14 fixed)
- 2026-12-23 self-correct: nothing due
- 2026-12-23 re-review: CLEAR (content:502cd3f4f31a)
- 2026-12-23 위 key는 패치를 적용한 내용의 key임. 적용 뒤 progress.md 말고 다른 파일이 바뀌면(#93이 바뀌거나 main 합치기 포함) 다시 보기가 필요함. 패치가 T-064를 Completed로 옮기므로 승인 줄을 먼저 더하고 적용할 것
- 2026-12-23 패치를 넣기 전 이 브랜치에서는 `sng-skills`와 `sng-conflicts`가 실패함(보호 파일인 스킬을 고쳐야 통과함). 패치를 적용한 사본에서는 새 테스트 4개와 관련 테스트 168개(새 테스트 포함), `check:docs`, `check:config` 통과
