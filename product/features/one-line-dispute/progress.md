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
- 2026-12-27 fix: `review.mjs`의 `disputeLine`이 이의 하나(번호, 판정, 이유)를 `- `로 시작하는 한 줄로 만들고, `main.mjs`가 검토자에게 줄 이의 칸을 그것으로 만듦
- 2026-12-27 verify: 완료 기준의 명령 통과. 실행기·작업 목록·변경 기록·위키를 다루는 테스트 파일 64개(테스트 1047개) 모두 통과. `check:docs`·`check:config`·`check:skills` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음, PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-27 확인 못 함: 실제 밤샘 실행에서 리더가 줄바꿈이 든 이의를 적는 것 (가짜 `gh`·`claude`로만 확인)
- 2026-12-27 self-correct: nothing due
- 2026-12-27 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
