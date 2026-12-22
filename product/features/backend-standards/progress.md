# backend-standards 진행 기록

T-062: 백엔드 공통 기준.

- 2026-12-22 task: T-062
- 2026-12-22 인터뷰 생략: 누가·왜·성공 기준이 승인된 상위 기획(expert-guides 기획(저장소 밖))에 있음
- 2026-12-22 reviewers: 1-5 (by hyeonjun)
- 2026-12-22 decision: Spring 지침(backend/AGENTS.md, application 참고 문서와 .ko.md)에 "외부 호출이 있는 흐름은 쓰기 서비스 전체 트랜잭션의 예외" 한 줄을 이번에 추가 (by hyeonjun)
- 2026-12-22 decision: 기준 문서는 concurrency, external-calls, access-and-errors 3개 먼저. queries와 schema-changes는 T-063로 (by hyeonjun)
- 2026-12-22 decision: 짧은 지침(be-feat 질문 10줄)도 함께 비교. 6번 실행 (by hyeonjun)
- 2026-12-22 decision: 판정은 엄격하게. "지금"이 0이면 멈추고 상의, 차이 1~2개면 2번씩 더 (by hyeonjun)
- 2026-12-22 review: plan 3 reviewers, 16 findings (15 fixed, 1 partly)
- 2026-12-22 approved: intent and acceptance (6 items) by hyeonjun
- 2026-12-22 approval: T-062 기획과 완료 조건 6개 ("승인한다.")
- 2026-12-22 red: 테스트 6개 모두 실패 확인(문서·표·예외·설치·업데이트·비교 기록이 아직 없음). 비교 시험의 시작 코드는 `./gradlew test` 통과
