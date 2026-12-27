# app-folders-connect progress

- 2026-12-27 task: T-208
- 2026-12-27 risky: 연결한 프로젝트에서 도는 검사와 CI의 설치 줄을 정함
- 2026-12-27 approved: intent and acceptance (3 items) by hyeonjun
- 2026-12-27 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 decision: 다시 기획하지 않고 기획 검토도 다시 하지 않음 — 사람이 "승인된 기획을 그대로 쓰고 다시 기획하지 마"라고 했고, 기획 검토는 3명이 끝냄(`../app-folders/cross-review.md`) (by 자율 작업)
- 2026-12-27 decision: 답 파일의 초안은 `apps`만 적고 코드가 `frontend`, `backend`를 계산함. 함께 적으면 거절하고, 저장하는 답 파일에도 `apps`만 적음 — 같은 사실을 두 곳에 적으면 어긋남. 검토자 3명의 의견이 같음(`questions.md` Q1) (by 자율 작업)
- 2026-12-27 decision: `checks`의 `paths`에 `"./"`(모든 파일)를 받음. 맨 위 앱의 검사가 나중에 생긴 폴더에서도 돎. 다른 앱이 검사받는 것으로는 세지 않음 — 검사가 조용히 빠지지 않게. 의견 셋 일치(Q2) (by 자율 작업)
- 2026-12-27 decision: 앱은 있는데 검사 명령이 없으면 `checks: []`를 적고, 연결할 때와 `scripts/verify`가 매번 알림. `npm init`이 적는 가짜 `test`는 명령으로 보지 않음 — 늘 실패하는 검사는 꺼지게 됨. 의견 셋 일치(Q3) (by 자율 작업)
- 2026-12-27 decision: 앱으로 보는 기준은 `questions.md` Q4의 a. 모르는 것은 질문 하나로 묶고, 고친 답 파일로 돌려도 찾았는데 답에 없는 앱을 알림. 의견 셋 일치 (by 자율 작업)
- 2026-12-27 decision: CODEOWNERS의 lint·구조 규칙 줄은 `apps`로 연결한 프로젝트에서 역할로 넣고, `stack`으로 연결한 옛 프로젝트는 업데이트해도 그대로 둠 — "이미 연결한 프로젝트는 그대로". 의견 셋 일치(Q5) (by 자율 작업)
