# resume-record 진행 기록

T-081: 재개할 때 run.json의 나머지 값도 확인하기.

- 2026-12-23 task: T-081
- 2026-12-23 reviewers: 2-3 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-081과 T-053 기록(`product/features/resume-criteria/`)으로 말할 수 있음 (by 자율 작업)
- 2026-12-23 decision: 실행 상태 전체는 이 컴퓨터의 봉인 파일에, origin에는 그 해시만 둠 — 의견 셋 일치, 값을 고르는 첫 안은 이미 셋을 빠뜨림 (by 자율 작업)
- 2026-12-23 decision: origin에 해시가 없거나 맞는 파일이 없으면 재개하지 않고, 남기지 못하면 시작·push·머지를 하지 않음 — 의견 셋 일치, 믿고 이어 가면 지우기만 해도 비켜 감 (by 자율 작업)
- 2026-12-23 decision: hook은 사람의 체크아웃에 있는 실행기를 띄우고 그 실행기가 고정 복사본을 확인한 뒤 넘김 — 의견 셋 일치, 새로 시작할 때와 믿는 것이 같음 (by 자율 작업)
- 2026-12-23 decision: 바뀐 값을 찾으면 봉인으로 이어 가고 보고서에 이름을 적음 — 의견 둘(위험 의견은 멈추자고 함), 바뀐 값을 쓰지 않음 (by 자율 작업)
- 2026-12-23 decision: origin을 읽지 못한 채 이어 간 실행은 끝까지 봉인·push·머지를 하지 않음 — 의견 셋 일치, 확인하지 못한 값이 믿을 기록이 되지 않게 (by 자율 작업)
- 2026-12-23 decision: 리더의 git 로그인을 막는 것은 별도 작업(T-093)으로 바로 다음에 — 의견 셋 일치, 비공개 저장소의 fetch가 깨질 수 있음 (by 자율 작업)
- 2026-12-23 review: plan 3 reviewers, 16 findings (13 fixed in the plan, 1 rejected, 2 next task)
- 2026-12-23 approved: intent and acceptance (5 items) by 자율 작업
- 2026-12-23 approved: acceptance (bug, 5 items) by 자율 작업
- 2026-12-23 red: ddee242 — 테스트 16개 중 15개 실패, 완료 기준 5개 모두 실패하는 테스트가 있음. 통과한 하나(끊긴 때마다 이어 감)는 고친 뒤에도 되어야 하는 것
- 2026-12-23 fix: 봉인(`record.mjs`)과 재개 확인(`resumeState`), hook은 늘 사람의 체크아웃에 있는 실행기를 띄움, 보고서의 되돌린 값 알림, 세 언어의 글
- 2026-12-23 decision: 리더가 git 설정을 바꾼 뒤에는 봉인하지 않음 — git이 설정에 적힌 프로그램을 실행기 로그인으로 돌릴 수 있음. 스스로 다시 읽다가 찾아 테스트로 재현하고 고침 (by 자율 작업)
- 2026-12-23 decision: `gh pr create`가 실패하고 그 브랜치에 열린 PR이 있으면 그것으로 이어 감 — 봉인하는 동안 PR을 연 직후 꺼질 틈이 길어져 "어느 순간에 끝나도 이어 간다"가 깨짐, 테스트로 재현하고 고침 (by 자율 작업)
- 2026-12-23 decision: 손으로 만든 실행 기록을 쓰는 기존 테스트 4개 파일은 준비 코드만 바꿈(고정 복사본의 자리, 실행기의 저장) — 재개가 봉인을 요구함, 단언은 그대로 (by 자율 작업)
- 2026-12-23 verify: 이 기능의 테스트 18개, T-053의 완료 기준 3개, 실행기·guard·hook·리뷰·문서 관련 테스트 385개, `npm run check:docs`·`npm run check:config` 통과, `scripts/audit-run . --base refs/remotes/origin/main` PASS. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-23 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-23 확인 못 함: 실제 GitHub가 `refs/pmx-auto/`에 올리고 지우는 것을 받는지 (자율 작업은 push하지 못해 이 컴퓨터의 bare 저장소로만 봄)
- 2026-12-23 확인 못 함: 실제 밤샘 실행을 끊고 `/pmx-auto resume`으로 잇는 것 (가짜 gh·claude로 실제 실행기 프로세스를 돌려 봄)
- 2026-12-23 확인 못 함: 새 en·zh 글을 원어민이 읽는 것
- 2026-12-23 self-correct: nothing due
