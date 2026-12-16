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
- 2026-12-17 기준·실패 테스트 커밋(2c75202): 새 기준 5개 모두 실패 확인 (human interventions: 0, none)
- 2026-12-17 진행 중 작업 기록(active-record.mjs, stage-line 쓰기, status.mjs elsewhere를 기록만 보게) → NOT VERIFIED(core-closure: 새 모듈이 보호 목록에 없음) → protected-paths.mjs core 목록에 추가 (human interventions: 0, none)
- 2026-12-17 문서: docs/topics/status-and-resume.md, docs/adr/0008, TASKS.md T-033(T-013 ④ 사람 확인) → VERIFIED (.pmaster/evidence/stage-records/20261216-233103-692-40dc) (human interventions: 0, none)
- 2026-12-17 확인 못 함: 실제 Claude Code 창에서 재시작 뒤 main의 "브랜치 옮기기" 안내(hook 입력·출력 테스트만, T-016과 같은 한계)
- 2026-12-17 decision: Stop hook도 진행 중 작업 기록을 쓴다(기준 record-at-stop 추가) — 입력 hook은 모델 차례 전에 돌아, 한 번의 입력 안에서 브랜치를 만들고 In Progress로 옮긴 세션(pmx-session open의 짧은 프롬프트 등)은 기록이 없었음(독립 검토의 지적). 예전 훑기로 돌아가는 대신 멈출 때마다 이미 도는 Stop hook에서 씀 — 첫 차례 도중의 강제 종료만 남음(알려진 한계) (by 자율 작업)
- 2026-12-17 approved: intent and acceptance (6 items, record-at-stop 추가) by 자율 작업
- 2026-12-17 기준·실패 테스트 커밋(a82d11f): record-at-stop 실패 확인 → Stop hook 쓰기(recordFromTasks), 기록 브랜치 확인을 show-ref로 → VERIFIED (.pmaster/evidence/stage-records/20261216-234303-531-3f83) (human interventions: 0, none)
- 2026-12-17 self-correct: skipped — `scripts/mistakes due`에 남은 것은 모두 다른 작업(T-009·T-017·T-019·T-020)의 실수로 T-029가 맡음. 이 작업의 실수(core-closure: hook이 불러오는 새 모듈을 protected-paths 목록에 넣지 않음)는 한 작업뿐이라 due 아님, 기존 검사가 잡음
