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
- 2026-12-27 decision: React + Vite 앱은 `index.html`이 있어야 앱으로 봄(`frontend/`는 전처럼 의존성만으로) — Vite로 만드는 라이브러리를 앱으로 짐작하지 않으려고 (by 자율 작업)
- 2026-12-27 decision: 앱이 여러 개일 때 CI의 Java는 Spring Boot 앱 가운데 가장 높은 버전 — 작업 하나에 Java를 하나만 설치하고, 낮은 버전으로는 높은 쪽이 빌드되지 않음 (by 자율 작업)
- 2026-12-27 iteration 1: 구현 전 app-find, app-propose, app-connected 셋 다 실패(커밋 1aeb29c), 구현 뒤 셋 다 통과. 연결 초안이 `frontend`, `backend` 대신 `apps`를 적으므로 `nextjs-adopt`, `pmx-adopt`, `skill-chain` 테스트의 기대값이나 입력을 새 목록에 맞춤. 옛 답 파일의 기대값은 그대로 둠
- 2026-12-27 확인 못 함: 사람이 쓰는 실제 저장소를 연결해 `scripts/verify --all`까지 돌려 보기. 테스트가 만든 저장소로만 확인함
- 2026-12-27 확인 못 함: 여러 앱을 설치하는 `pmaster.yml`을 GitHub Actions에서 실제로 돌려 보기. 적힌 줄만 확인함
- 2026-12-27 확인 못 함: 실제 Claude Code 창에서 `/pmx-adopt`가 앱 목록을 보여 주고 승인을 묻는지. 스킬 글만 확인함
- 2026-12-27 iteration 2: 1회차 검토의 지적을 고침. ① `pmaster.yml`의 설치 줄을 역할과 상관없이 목록에서 만들고, 없는 `frontend/`의 줄을 남기지 않음 ② version catalog나 자체 플러그인을 쓰는 Spring Boot 앱을 찾음 ③ 고친 답 파일로 돌려도 남은 질문을 보여 줌 ④ 다른 앱 안에 있는 모르는 앱도 물음 ⑤ 급하지 않은 지적 넷(검사 이름이 겹치는 두 폴더, `.nvmrc`, workspace에 들지 않는 앱, README 문장). 새 테스트는 고치기 전 코드에서 실패함
- 2026-12-27 decision: fresh-3-r1-3(첫 화면 스택이 지침을 정함)은 문제가 아니라고 답함 — `skillsFor`와 `expertsFor`는 화면이나 서버가 있는지만 보고 스택 이름을 보지 않음. 앱 순서를 뒤집어도 스킬과 지침이 같은지 보는 테스트를 더함 (by 자율 작업)
