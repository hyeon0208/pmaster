# exact-test-names 진행 기록

- 2026-12-30 task: T-044
- 2026-12-30 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-30 review: plan 2 reviewers, 16 findings (15 fixed)
- 2026-12-30 decision: node, vitest, Playwright, Gradle을 한 번에 함 — JUnit XML 읽기 하나로 셋이 해결됨. 의견 셋 일치 (by 자율 작업)
- 2026-12-30 decision: 서명은 이름순 첫 테스트의 파일과 이름이고 오류 글은 증상 칸에만 둠 — 전체나 오류 글을 넣으면 STOP이 쉽게 다시 셈. 의견 셋 일치 (by 자율 작업)
- 2026-12-30 decision: 숫자는 남기고 UUID·긴 16진수·시각·임시 경로만 지움(ADR 0064) — 숫자만 다른 이름은 다른 테스트임. 검토자의 권고 (by 자율 작업)
- 2026-12-30 decision: `PMX_TEST_REPORTS`의 JUnit XML만 문서에 약속함 — 연결한 프로젝트는 스스로 더해야 함. 의견 셋 일치 (by 자율 작업)
- 2026-12-30 decision: 정해 둔 꼴의 `node --test` 명령에만 리포터를 붙이고 로그에 실제 명령을 적음 — 의견 셋 일치 (by 자율 작업)
- 2026-12-30 decision: 보고서 원본은 실패했을 때도 지움 — CI가 증거 폴더를 올림 (by 자율 작업)
- 2026-12-30 approved: intent and acceptance (10 items) by 자율 작업
- 2026-12-30 red: 새 테스트 17개 가운데 16개 실패(통과한 하나는 보고서가 없을 때 지금처럼 글에서 고르는 것), vitest-reports도 실패
