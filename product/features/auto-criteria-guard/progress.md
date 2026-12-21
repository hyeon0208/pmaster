# auto-criteria-guard 진행 기록

T-046: 승인된 완료 기준을 고치려 하면 바로 막기.

- 2026-12-22 task: T-046
- 2026-12-22 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-22 작은 기능: guard 한 곳(`scripts/lib/guard.mjs`)의 막기 규칙, 새 API·표·라이브러리 없음
- 2026-12-22 decision: 결과가 승인본과 같은 쓰기는 허락, 계산 못 하면 막음 — 되돌리는 쓰기까지 막으면 한 바퀴를 또 잃음, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 기준 브랜치가 없거나 git이 실패하면 막지 않음 — 실행기 판정이 남고 잘못 막으면 작업이 멈춤, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 아직 커밋 안 한 main 파일의 main 항목 바꾸기·빼기는 막고 새 항목은 허락 — 실행기 withMain 규칙과 같음, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: PMX_AUTO_RUN이 있는 모든 세션에 적용, 실행기 조상 확인은 쓰지 않음 — 막는 규칙이라 필요 없음, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 결과를 계산 못 하는 도구(NotebookEdit, MCP 쓰기)는 승인된 파일이면 막음 — 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 승인본은 실행기가 run.json에 저장한 값을 먼저 쓰고 없으면 git 기록 — 기준 커밋을 고쳐 써도 실행기와 같은 값, 기술·위험 의견 (by 자율 작업)
- 2026-12-22 decision: 막는 글에 파일, 승인본 출처(커밋), Bash로 바꿔도 실행기가 돌려보냄, 되돌리는 법, BLOCKED를 적고 승인본 전문은 싣지 않음 — 의견 셋 (by 자율 작업)
- 2026-12-22 review: plan 1 reviewers, 7 findings (6 fixed)
- 2026-12-22 decision: criteriaFacts와 승인본 계산을 scripts/lib/auto/criteria.mjs로 옮겨 실행기와 guard가 같은 함수를 부르고, guard는 쓰기 결과를 "커밋 하나 더"로 넘김 — 임시 git 객체로 main.mjs를 부르는 안은 guard가 키·GitHub 모듈을 읽고 서로 읽는 구조가 됨, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: guard는 run.json의 저장 승인본을 믿고, 재개 때 run.json을 다시 읽는 위험은 TASKS.md에 따로 적음 — guard가 이미 그 폴더 쓰기를 막고 이번 변경 전부터 있던 길, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 approved: intent and acceptance (6 items) by 자율 작업
