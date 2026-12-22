# protected-table 진행 기록

T-030: 보호 파일 목록을 표 하나에서 만들기(②③④).

- 2026-12-22 task: T-030
- 2026-12-22 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-22 작은 기능: 표의 칸 하나, 쓰지 않는 내보내기 하나, 테스트 하나만 바뀌고 새 API·라이브러리·되돌리기 어려운 결정 없음
- 2026-12-22 review: plan 1 reviewers, 8 findings (7 fixed)
- 2026-12-22 decision: ④는 소스 글 방식을 지우지 않고 실행 기록을 더함(작업 줄의 "대신"과 다름) — 한 번 실행은 가지 않은 갈래를 못 봐 승인된 core-closure 기준이 약해짐, 의견 셋과 검토자 일치 (by 자율 작업)
- 2026-12-22 decision: 표의 행에 owners를 두고 CODEOWNERS는 guard.mjs에서 표로 만들며 경로 줄은 그대로 — 목록이 하나가 되고 업데이트가 약화로 세지 않음, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: acceptance.json은 같은 표의 guard: false 행 하나 — 검토만 받는 파일이고 따로 목록을 두면 다시 둘이 됨 (by 자율 작업)
- 2026-12-22 decision: PROTECTED를 없애고 CODEOWNERS 머리말의 그 낱말은 사람 할 일(T-059)로 남김 — 자율 작업은 .github/를 고칠 수 없음 (by 자율 작업)
- 2026-12-22 approved: intent and acceptance (3 items) by 자율 작업
