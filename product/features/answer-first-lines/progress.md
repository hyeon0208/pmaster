# answer-first-lines 진행 기록

T-261: 답의 맨 위에 항상 세 가지를 먼저 적게 하는 규칙.

- 2026-12-31 task: T-261 (feature)
- 2026-12-31 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-31 risky: 매 입력과 세션 시작의 hook이 읽는 코드와 반영 절차의 글을 바꿈
- 2026-12-31 review: plan 2 reviewers, 13 findings (11 fixed)
- 2026-12-31 decision: 세 줄은 일을 마치거나 멈추는 답에만 쓰고 간단한 질문의 답에는 쓰지 않음 — 모든 답에 붙으면 읽지 않게 됨, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 세 줄의 틀은 진행 중인 작업이 없는 단계 줄에도 붙임 — 마지막 답을 쓸 때 작업은 이미 완료로 옮겨져 있음, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 자율 작업 세션에는 세 줄도 실패한 PR도 넣지 않음 — 볼 사람이 없고 리더의 답은 실행기가 읽는 꼴이어야 함, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 묻지 않고 정한 검토자 수는 `reviewers: default (by pmx-run)`으로 적음 — 하지 않은 승인을 사람 이름으로 남기지 않음, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 사람의 Codex를 검토자로 쓸지는 전처럼 프로젝트마다 한 번 물음 — 보낸 코드는 되돌릴 수 없어 사람의 답이 필요함, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 내 PR은 `gh`에 로그인한 계정이 연 열린 PR이고, 세션을 새로 열거나 이어 열 때마다 새로 묻고 5초에 끊음 — 옛 결과를 보이면 이미 고친 PR을 실패라고 함, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 decision: 도는 실행의 `auto/<실행 번호>/` 브랜치만 뺌 — 실행기가 고치는 중이고, 전체를 빼면 앞 실행의 실패가 숨음, 의견 tech (by 자율 작업)
- 2026-12-31 decision: 뒤늦은 충돌과 머지를 기다리는 PR은 보이지 않음 — 사람이 정한 범위가 실패한 PR이고, 한 번 묻는 것으로는 충돌을 놓칠 수 있음, 의견 셋 일치 (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (6 items) by 자율 작업
- 2026-12-31 red: dc74e711에서 여섯 항목(테스트 11개) 모두 실패
- 2026-12-31 fix: 단계 줄과 pmx-run 8절에 첫 세 줄, 7절의 CI 기다리기를 한 번 보기로, 1절의 검토자 수 질문을 기본값과 한 줄 알림으로, 세션 시작에 `failedPrs`. `scripts/pmx-session prs`와 검사 상태를 함수 하나(`prChecks`)로 읽고, 다시 돌린 검사의 마지막 것만 보는 것은 세션 시작의 줄에만 씀(`prs`의 결과는 전과 같음)
- 2026-12-31 decision: `scripts/test/short-root-rules.test.mjs`의 기록 형식 한 줄을 `(by <person>)`에서 `(by pmx-run)`으로 바꿈 — 묻지 않은 수의 기록 형식이 이 작업에서 바뀜, 테스트는 줄지 않음 (by 자율 작업)
- 2026-12-31 wiki: docs/wiki/architecture/status-and-resume.md, docs/wiki/architecture/review.md, docs/wiki/architecture/subscribed-codex.md, docs/wiki/decisions/review.md, docs/wiki/features/built-features.md, docs/adr/0069-answers-say-done-and-ci-is-not-awaited.md
- 2026-12-31 확인 못 함: 실제 GitHub에서 `gh`가 주는 답(가짜 `gh`로만 확인)
- 2026-12-31 확인 못 함: 실제 답이 세 줄로 시작하는지(안내하는 글과 hook의 출력만 확인)
- 2026-12-31 review: 코드 단계 pmx-review, judge, land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-31 self-correct: nothing due
- 2026-12-31 tests: 완료 기준 6개, 단계 줄·이어 하기·CI 판정·검토자·PR 목록·문서 guard·Codex·스킬·문서·위키의 테스트와 check:docs·check:config·check:skills 통과. 전체 테스트는 CI가 돌림
