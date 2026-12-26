# one-line-dispute 진행 기록

T-097: 검토자에게 묻는 지적과 머지 판정이 보는 지적을 같게 하기.

- 2026-12-27 task: T-097
- 2026-12-27 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: small — `review.mjs`와 `main.mjs`에서 검토자가 받는 글의 한 칸을 만드는 몇 줄만 바뀜. 답을 세는 규칙과 머지 관문은 그대로임 (by 자율 작업)
- 2026-12-27 decision: T-097의 ①(묻는 목록과 판정이 같은 답을 봄)은 코드를 바꾸지 않음 — T-173(#184)이 `reviewsNow` 하나로 이미 고침. `roundFacts`가 그 목록을 관문에 그대로 넘기는 것을 읽었고 `closed-next-round`·`asked-again-after-resume` 테스트 3개가 통과함 (by 자율 작업)
- 2026-12-27 decision: 이의는 기록할 때가 아니라 검토자에게 줄 때 번호까지 합쳐 한 줄로 만듦 — 이미 적힌 이의와 번호에 든 줄바꿈도 함께 막음 (by 자율 작업)
- 2026-12-27 approved: intent and acceptance (1 items) by 자율 작업
- 2026-12-27 approved: acceptance (bug, 1 items) by 자율 작업
- 2026-12-27 red: 새 테스트가 고치기 전 코드에서 실패함. 검토자가 받는 글에 이의에 적은 칸 제목 셋이 따로 선 줄로 나옴
