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
- 2026-12-30 design: 화면이 바뀌지 않음. 화면 앱에서는 테스트 도구의 설정만 고침
- 2026-12-30 iteration 1: 새 테스트 17개, verify·CI 부분·실수 기록·설치·문서 관련 테스트 통과. 설치 테스트 하나는 새 파일이 git에 없어 실패했고(설치는 git이 아는 파일만 옮김), 더한 뒤 통과
- 2026-12-30 iteration 2: 진짜 도구로 한 번씩 확인함: Playwright의 실패하는 시험(`t044-tmp.spec.ts > cart › pays`), Gradle·Kotest의 실패(`com.example.zz.ZzTest > Then: name "x"`), 예제 앱의 vitest. 임시 파일은 지움
- 2026-12-30 self-correct: nothing due
- 2026-12-30 확인 못 함: CI의 네 부분이 GitHub에서 `part-<n>.reports/`를 올리고 받는 것(같은 폴더 구조로 내 컴퓨터에서만 확인함)
- 2026-12-30 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
