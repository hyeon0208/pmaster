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

## Review (plan) 2026-12-22 20:06 expert-guides

Reviewers: 2 (size small, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| Next.js 틀의 Expert View 누락 (1, 2) | accepted | `templates/frontend/nextjs/AGENTS.md:25` 확인. 6곳으로 늘림 |
| 지우는 문단에 규칙이 있음 (1, 2) | accepted | 백엔드 두 줄과 디자인 폴더 hook 안내를 남김. 프론트 관점 줄은 버림 |
| Spring 예외의 내용이 없음 (1, 2) | accepted | 예외의 뜻과 검사할 다섯 가지를 적음 |
| guides-read가 위치를 안 봄 (1, 2) | accepted | 첫 작업 단계나 그 앞, 표와 정확히 같은지 봄 |
| 업데이트가 바꾸지 않는 파일 (2) | accepted | 한계와 CHANGELOG 안내를 적음 |
| TASKS와 intent의 범위가 다름 (1, 2) | accepted | TASKS에서 리뷰를 뺌 |
| 출처 줄이 낡음: NOTICES, SKILLS.md (1, 2) | accepted | 둘 다 기준에 넣음 |
| 옛 테스트가 남음 (2) | accepted | 승인 뒤 기준 커밋에서 새로 씀 |
| guides-updated의 충돌 조건 (1) | accepted | 양쪽이 모두 고친 경우로 적음 |
| 보안 가이드를 읽는 범위 (1) | accepted | 백엔드는 늘, 프론트는 네 가지 조건 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 단계 스킬 안에 직접 쓰기 | keep | QA·보안은 여러 단계가 함께 쓰고, T-063이 같은 위치에 이어진다 |
| T-063 뒤에 효과를 비교하고 차이가 없으면 줄이기 | keep | 사용자가 효과 비교를 조건에서 뺐다. 가이드가 이미 하나에 0.5KB다 |

## Review (code) 2026-12-22 20:15 expert-guides

Reviewers: 5 (size large, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, screen | chief architect | Claude sub-agent |  |
| goal-3 | goal | senior product manager (PM) | Claude sub-agent |  |
| structure-4 | structure | tech lead (project rules and reference code) | Claude sub-agent |  |
| security-5 | security | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| Next.js 틀에서 상태·접근성 규칙이 사라짐 (bugs-1, fresh-2, goal-3) | accepted | React판의 절을 넣고 테스트로 확인. frontend.md에도 상태 한 줄 |
| "다른 빈에 둔다"가 backend/AGENTS.md에 없음 (bugs-1, fresh-2, structure-4, security-5) | accepted | 문장을 넣고 세 곳 모두 테스트로 확인 |
| CHANGELOG 안내에서 참고 문서가 빠짐 (bugs-1, fresh-2, goal-3, structure-4) | accepted | 두 곳 모두, 새 릴리스에서 복사하라고 적음 |
| pmx-update 주제 문서에 docs/experts가 없음 (structure-4) | accepted | 표에 더함 |
| 가이드가 보호 경로가 아님 (security-5) | rejected | 옛 관점이 있던 AGENTS.md도 같아 약해진 것이 아니다. 보호 범위를 넓히는 것은 사람이 정할 일이라 T-063에 적음 |
| 비교 결과에 로컬 경로가 남음 (security-5) | accepted | 거부된 명령은 횟수만 남기고 실행기를 뺌 |
| "이미 있는 모습"의 우선순위 (fresh-2) | accepted | 디자인 시스템, 만든 화면, 최근 승인된 디자인 순 |
| T-067~T-069의 근거가 없음 (goal-3) | accepted | 사용자 요청 날짜를 적음 |
| guides-updated 테스트가 느림 (bugs-1) | rejected | 완료 조건이 두 번의 업데이트를 요구한다. 단독 실행은 파일 전체가 약 23초, 81초는 검토 다섯이 함께 돌 때 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| Spring 예외 전체를 참고 문서에만 두기 | keep | 완료 조건이 세 곳 모두를 요구한다. 문장을 같게 맞춤 |
| 비교 자료 빼기 | change now | 생성된 코드 diff, 실행 기록, 실행기를 뺌(약 300KB). 과제·채점·결과만 남김 |
| 가이드 안내를 스킬 한 곳에만 두기 | keep | 스킬 없이 폴더에서 일할 때도 읽게 함. "시작 전에 읽는다"로 고침 |

