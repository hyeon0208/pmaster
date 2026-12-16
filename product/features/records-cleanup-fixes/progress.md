# records-cleanup-fixes 진행 기록

T-013: records-cleanup(T-007) 검토에서 남은 지적 ① 대화 기록을 꾸며 Read를 흉내 냄 ② 같은 실패 횟수가 증거 보관 개수에 기댐 ③ 큰 대화 기록을 hook마다 통째로 읽음 ④ 횟수 기록을 `.pmaster/state/runs/`로 옮기는 다른 설계.

- 2026-12-17 task: T-013
- 2026-12-17 reviewers: 1 (by 자율 작업, 사람의 말 "검토 1")
- 2026-12-17 재현: ① guard가 `echo … >> ~/.claude/projects/<프로젝트>/<세션>.jsonl`·`rm <대화 기록>`을 통과시킴 ② 같은 실패 2번 뒤 첫 실행 폴더를 지우면 세 번째 실패에서 STOP이 나오지 않음 ③ 이 컴퓨터의 420MB 대화 기록에서 문서 guard 한 번에 1.1초·메모리 1.8GB, Node 힙 32MB에서 64MB 대화 기록이면 hook이 메모리 초과로 죽어 Edit가 막히지 않음
- 2026-12-17 decision: ① guard가 Claude Code `projects` 폴더에서 `memory/` 밖으로의 쓰기·복사·옮기기·지우기를 막고 읽기는 엶 — `>>`·`cp`·`rm`이 가장 쉬운 길이고 대화 기록은 되살릴 수 없음, `memory/`는 에이전트가 정상적으로 씀. 스크립트 쓰기는 못 막는 한계를 ADR 0003에 적음. 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 decision: ② result.json에 `streak`을 적고 횟수는 max(남은 실행을 거슬러 센 값, 직전 실행 streak + 1) — 지운 실행이 있어도 줄지 않고, 직전 result.json을 낮춰도 거슬러 센 값 아래로 안 내려감(위험 관점 조건), 동시 실행 기준(concurrent-verify)도 그대로. 보관 개수는 승인된 기준 문구라 그대로. 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 decision: ③ 4MB 조각으로 흘려 읽고 관련 낱말이 없는 줄 묶음은 건너뜀, 캐시 없음 — 상태 파일을 다시 만들지 않음(ADR 0003 취지), 판단은 같음. 조각 경계에 걸친 줄을 테스트로 둠(기술·위험 조건). 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 decision: ④ 이번에는 하지 않고 TASKS.md에 사람 확인 항목으로 남김 — 사람이 2026-12-16(T-012)에 받아들인 되돌리기 어려운 근거(증거에서 셈, ADR 0004)를 자율 작업이 하루 만에 다시 바꾸지 않음, ②로 보관 개수 연결은 풀림. 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 decision: ⑤ ADR 0003·0004 Status를 사람 확인(2026-12-16, T-012, records-cleanup intent 변경 이력)에 맞춰 accepted로 고침 — intent에 날짜와 함께 확인 기록이 있음. 의견 3명 모두 A (by 자율 작업)
- 2026-12-17 approved: acceptance (bug, 3 items) by 자율 작업
