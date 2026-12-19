# failure-signature 진행 기록

T-029: 쌓인 실수 기록(self-correct) 정리.

- 2026-12-19 task: T-029
- 2026-12-19 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-19 원인: `scripts/lib/verify/signature.mjs` errorLine이 통과한 `✔ a change that keeps or adds assertions passes` 줄을 낱말 assert 때문에 오류 줄로 고름. root-test-scripts 실패가 원인과 상관없이 한 서명이 됨(10개 작업)
- 2026-12-19 측정: main checkout에 남은 verify 증거의 실패 54건에 고칠 규칙을 대 봄 — 모두 첫 ✖ 줄을 고르고, 같은 원인의 연속 실행 3묶음(3번씩)은 서명이 그대로라 STOP이 계속 걸림
- 2026-12-19 작은 기능: 서명 줄 고르기 한 곳과 중복 비교 한 줄, 새 API·표·라이브러리 없음 (버그 순서로 진행)
- 2026-12-19 review: plan 1 reviewers, 8 findings (8 fixed)
- 2026-12-19 decision: 서명 규칙을 자율 작업이 고침 — 세는 규칙(ADR 0004)은 그대로이고 파일 머리말이 약속한 동작을 되살리는 버그 수정, 의견 셋 일치(조건: STOP을 양쪽으로 테스트 → node-stop-by-test) (by 자율 작업)
- 2026-12-19 decision: 검사·acceptance 중복 비교에서 줄 끝의 걸린 시간만 뺌, 저장하는 증상은 그대로 — 의견 셋 일치 (by 자율 작업)
- 2026-12-19 decision: adopt-root-package 4묶음과 review-unify/auto-range는 task-only — 막는 검사가 있다고 잘못 적지 않음, 의견 셋 일치 (by 자율 작업)
- 2026-12-19 decision: root-test-scripts 10줄은 머지 전이라 proposed, 머지 뒤 T-040에서 resolved — T-014 검토의 규칙, 의견 셋 일치 (by 자율 작업)
- 2026-12-19 approved: acceptance (bug, 3 items) by 자율 작업
