# read-only-copy 진행 기록

T-112: 읽기 전용 파일이 있어도 테스트의 복사본을 쓸 수 있게 하기 (자율 작업 FINAL-FIX: 최종 점검의 전체 검사 NOT VERIFIED).

- 2026-12-23 task: T-112
- 2026-12-23 reviewers: 2-3 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 size: small — 테스트 도우미 하나와 테스트, 문서만 바뀜 (by 자율 작업)
- 2026-12-23 decision: 원인은 읽기 전용으로 덮어쓴 `workflow.config.json` — 최종 점검의 로그(EACCES)와 `freeze`·`frozenChecks`·`copyRepo`의 코드가 맞고, 최종 점검의 검토자도 같은 원인을 찾음 (by 자율 작업)
- 2026-12-23 decision: 테스트 도우미를 고치고 실행기의 `frozenChecks`는 T-113으로 남김 — 도는 중인 실행기는 시작할 때의 코드를 써서 실행기만 고치면 이번 최종 점검이 다시 실패하고, 머지를 판정하는 코드라 작은 변경이 아님 (by 자율 작업)
- 2026-12-23 decision: 작업 번호는 T-112부터 — T-111은 다른 브랜치(`feat/T-067-codex-reviewer`)가 이미 씀 (by 자율 작업)
- 2026-12-23 approved: intent and acceptance (1 items) by 자율 작업
- 2026-12-23 approved: acceptance (bug, 1 items) by 자율 작업
- 2026-12-23 red: `test: read-only-copy acceptance criteria` 커밋에서 최종 점검과 같은 `EACCES: permission denied … workflow.config.json`으로 실패
- 2026-12-23 fix: `copyRepo`가 복사한 파일마다 주인의 쓰기 권한을 더함(실행 권한은 그대로)
- 2026-12-23 verify: `protected-table.test.mjs`와 `codeowners.test.mjs` 17개 통과, 이 기능의 기준 1개와 `protected-table`의 기준 3개 통과, `npm run check:docs`·`npm run check:config` 통과. `scripts/verify`와 전체 테스트는 PR의 CI와 자율 작업의 최종 점검이 돌림 (human interventions: 0, none)
- 2026-12-23 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-23 확인 못 함: 설정이 읽기 전용인 checkout 전체에서 closure-by-running이 통과하는지(guard가 복제본의 설정 파일 권한을 바꾸는 명령을 막아 임시 저장소로만 재현함, 다음 최종 점검이 확인함)
- 2026-12-23 self-correct: nothing due
