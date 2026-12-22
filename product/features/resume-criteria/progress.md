# resume-criteria 진행 기록

T-053: 재개할 때 run.json에서 바뀐 승인 기준을 믿지 않기.

- 2026-12-23 task: T-053
- 2026-12-23 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-053과 T-046 기록(`product/features/auto-criteria-guard/`)으로 말할 수 있음 (by 자율 작업)
- 2026-12-23 decision: 저장된 기준은 origin에 올린 브랜치 끝과 견주고, 거기 없는 파일만 브랜치의 기준 커밋과 견줌 — 의견 셋 일치, 기준 커밋은 저장본처럼 리더가 바꿀 수 있는 사본 (by 자율 작업)
- 2026-12-23 decision: 다르면 그 작업을 보류하고 자동으로 다시 하지 않음. 올린 커밋과 다르면 한 건이라도 실행을 멈추고, 로컬 기준 커밋하고만 다르면 나머지는 이어 감 — 두 번 물음(questions.md, questions-2.md). 위험 의견의 안이고 나머지 둘의 바꿀 조건과 같음: 거짓 정지는 로컬 비교에서만 남 (by 자율 작업)
- 2026-12-23 decision: 올린 파일인데 저장된 기준이 없으면 지워진 것으로 봄 — 의견 셋 일치, 실행기는 올리기 전에 저장함 (by 자율 작업)
- 2026-12-23 decision: origin을 읽지 못하면 재개를 시작하지 않고 이유를 알림 — 기술·위험 의견, 사람이 다시 칠 수 있음 (by 자율 작업)
- 2026-12-23 decision: run.json의 다른 값(고정 복사본의 자리와 해시가 첫째)은 이번에 다루지 않고 TASKS.md에 적음 — 의견 셋 일치 (by 자율 작업)
- 2026-12-23 review: plan 1 reviewer, 11 findings (8 fixed in the plan, 1 known limit, 1 by decide, 1 next task)
- 2026-12-23 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-23 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-23 red: fe6290e `test: resume-criteria acceptance criteria`에서 세 항목 모두 동작을 보는 단언에서 실패(10개 가운데 7개: 바뀐 기준으로 T-1이 머지됨, HEAD를 올림, origin을 못 읽어도 시작함). 나머지 3개는 이어 가야 하는 정상 재개라 그때도 통과
- 2026-12-23 fix: 견주는 함수 `changedCriteria`(`criteria.mjs`), origin에 묻기와 보류·멈춤(`main.mjs` `askOrigin`·`checkRecord`), 판정한 커밋만 올리기(`pushBranch`), 이유 글 세 언어. 사람이 PR 브랜치에 올린 커밋을 덮어쓰지 않는 테스트를 더함
- 2026-12-23 verify: 이 기능의 테스트 11개, 실행기·guard·리뷰 관련 테스트 225개, `npm run check:docs`·`npm run check:config` 통과, `scripts/audit-run . --base refs/remotes/origin/main` PASS. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-23 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-23 self-correct: nothing due
- 2026-12-23 확인 못 함: 실제 `/pmx-auto resume`에서 GitHub의 올린 커밋과 견주는 것(가짜 `gh`·`claude`와 로컬 bare 저장소로만 확인)
- 2026-12-23 확인 못 함: origin이 1분 동안 답하지 않아 끊기는 것(저장소가 없어 바로 실패하는 경우만 확인)
- 2026-12-23 확인 못 함: 중국어·영어 이유 글의 자연스러움(원어민 확인 없음)
