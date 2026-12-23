# prove-install-failed 진행 기록

T-085: 의존성 설치 실패를 prove-check의 증명으로 세지 않기.

- 2026-12-23 task: T-085
- 2026-12-23 reviewers: 2-3 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-085와 재현 결과로 말할 수 있음 (by 자율 작업)
- 2026-12-23 review: plan 2 reviewers, 13 findings (9 fixed in the plan, 4 decided)
- 2026-12-23 decision: 설치가 실패한 폴더의 집합이 세 경우에서 같아야 증명 — 의견 셋 일치. 1번이나 2번만 실패해도 거짓 PROVEN이 남 (by 자율 작업)
- 2026-12-23 decision: 폴더 이름 없이 실패한 설치는 한 경우만 그래도 증명 아님 — 의견 셋 일치, 같은 실패인지 알 수 없음 (by 자율 작업)
- 2026-12-23 decision: 같은 폴더라도 node_modules가 남았는지가 다르면 다른 실패로 봄 — 의견은 둘이 범위 밖, 위험 의견이 함께 견주기. 검토자가 실제 npm으로 postinstall 실패 뒤 남는 것을 확인했고 한 줄로 막을 수 있음 (by 자율 작업)
- 2026-12-23 decision: 설치가 달라진 경우부터 검사 명령과 남은 경우를 돌리지 않고, 까닭은 설치를 먼저 말함 — 의견 셋 일치, 결과가 이미 정해짐 (by 자율 작업)
- 2026-12-23 decision: 한 번 설치해 세 경우에 복사하는 방법은 하지 않고 작업으로도 남기지 않음 — 의견 셋 일치 (by 자율 작업)
- 2026-12-23 decision: worktree-deps의 일부만 된 복사가 0으로 끝나는 것은 TASKS.md T-098로 남김 — 의견 둘, 여러 곳이 쓰는 스크립트에 지우기를 더하는 일이라 자기 테스트가 필요함 (by 자율 작업)
- 2026-12-23 approved: intent and acceptance (6 items) by 자율 작업
- 2026-12-23 approved: acceptance (bug, 6 items) by 자율 작업
- 2026-12-23 red: `test: prove-install-failed acceptance criteria` — 새 테스트 12개가 모두 고치기 전 코드에서 실패. 거짓 PROVEN을 보는 8개는 지금 `prove-check: PROVEN`이 나옴
