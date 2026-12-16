# stage-records progress

- 2026-12-17 task: T-025
- 2026-12-17 reviewers: 1 (by 자율 작업, 사람이 시작할 때 "검토 1")
- 2026-12-17 인터뷰 생략: 작업 줄과 T-017·T-013 검토가 대안 넷과 그 목표를 이미 적었음 (by 자율 작업)
- 2026-12-17 decision: ④(단계 계산 근거를 구조 기록으로) 하지 않음 — ADR 0006이 버린 상태 파일 안과 같고 커밋되는 progress.md 줄이 worktree·clone을 따라감, 의견자 셋 모두 같음 (by 자율 작업)
- 2026-12-17 decision: ⑤ 진행 중 작업 기록을 만듦: 매 입력 hook이 git 공통 폴더 `pmaster/active/<id>.json`에 쓰고, 다른 브랜치 찾기는 그 기록만 봄(브랜치 이름 훑기 뺌) — 짐작 대신 기록, worktree끼리 공유(기술·위험 의견), auto/·분리된 HEAD·자율 작업에서는 쓰지 않고 깨진 기록은 없는 것으로(위험 의견) (by 자율 작업)
- 2026-12-17 decision: ⑥(이어 하기 말 고르기를 hook에서 빼기) 하지 않음 — ADR 0005, 목록에 없는 말은 pmx-run Resume 절이 이미 받음, 의견자 셋 모두 같음 (by 자율 작업)
- 2026-12-17 decision: T-013 ④(같은 실패 횟수를 `.pmaster/state/runs/`로) 이번에 하지 않고 사람 확인 작업으로 TASKS.md에 남김 — 사람이 확인한 ADR 0004와 안전장치를 사람 없이 바꾸지 않음, 의견자 셋 모두 같음 (by 자율 작업)
- 2026-12-17 decision: land는 바꾸지 않음 — 반영된 작업 기록은 읽을 때 걸러지고 main에서 입력하면 hook이 지움, 더 작은 변경 (by 자율 작업)
- 2026-12-17 approved: intent and acceptance (5 items) by 자율 작업
