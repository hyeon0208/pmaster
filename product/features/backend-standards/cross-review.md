## Review (plan) 2026-12-22 18:00 backend-standards

Reviewers: 3 (size normal, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, security | chief architect | Claude sub-agent |  |
| goal-3 | goal, tests | senior product manager (PM) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| Spring의 클래스 단위 트랜잭션 규칙과 새 기준이 충돌 (bugs-1) | accepted | AGENTS.md:19와 참고 문서:26에서 확인. 사용자가 예외 추가를 고름. spring-exception 항목 |
| 개편 전 0이면 효과 없이 통과 (셋 모두) | accepted | 사용자가 엄격한 판정을 고름 |
| 문서를 실제로 읽었는지 검사하지 않음 (bugs-1, goal-3) | accepted | 읽은 파일 기록과 검사. 읽지 않은 실행도 결과로 셈 |
| 전 실행을 먼저 커밋했는지 명령으로 확인 (bugs-1, goal-3) | partly | progress.md에 커밋 순서를 적음. PR이 squash로 합쳐지면 커밋이 사라져 명령으로 계속 검사할 수 없음 |
| 같은 조건·재실행 규칙·원문 경로 기록 (bugs-1, goal-3, fresh-2) | accepted | 비교 방법과 standards-compared에 넣음 |
| 채점자가 지침을 알아챌 수 있음 (bugs-1) | accepted | 채점 전에 경로를 가림 |
| DB 수준 보장은 H2 테스트로 확인되지 않음 (bugs-1) | accepted | 근거가 되는 제약·잠금·조건부 갱신을 줄로 적음 |
| Spring이 아닌 백엔드, 이미 있는 경로 (bugs-1, fresh-2) | accepted | none이 아니면 설치. 같은 경로가 있으면 지금 규칙대로 멈춤 |
| backend/AGENTS.md는 업데이트 대상이 아님 (bugs-1) | accepted | OWNED에서 확인. 전달 범위를 intent에 적음 |
| 번역 검사가 약함, 금지 낱말의 "등", 한국어판 크기 (bugs-1, goal-3) | accepted | 목록·비교 항목·크기를 확정 |
| 운영 판단과 보안 판단이 빠짐 (bugs-1, fresh-2) | accepted | 문서별 담는 판단에 넣음. 느린 조회는 조회 기준과 함께 T-063 |
| 실행 권한·비용 상한·개인정보 (fresh-2) | accepted | 비교 방법에 넣음 |
| 현재 사용자를 아는 방법이 없음 (fresh-2) | accepted | 시작 코드에 넣음 |
| "왜"가 부정확함 (fresh-2) | accepted | Expert View에 한 줄이 있음을 적음 |
| 과제가 조회·DB 변경을 재지 않음 (fresh-2, goal-3) | accepted | 두 주제를 T-063으로 옮김 |
| Claude와 Codex 리뷰가 빠짐, 읽은 양이 늘면 이유 보고 (goal-3) | accepted | intent에 넣음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| be-feat에 질문 10줄만 넣기 | change now | 사용자가 함께 비교하기로 함 |
| 효과를 잴 수 있는 주제부터 | change now | 사용자가 3개 먼저를 고름 |
| 차이가 작으면 더 돌리기 | change now | 사용자가 고름 |

