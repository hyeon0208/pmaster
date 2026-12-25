## Review (plan) 2026-12-25 11:53 wiki-ingest

Reviewers: 1 (size normal, range 1 from the autonomous run's start screen)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 자기 문서 체계를 쓰는 프로젝트에서 기준끼리 충돌 | 고침(일부) | 그 프로젝트의 `AGENTS.md`에서는 줄을 뺌. 스킬 파일은 `pmx-ask`처럼 두고, 위키가 없으면 멈춤 |
| "결정" 절이 비어 있고 독립 대조가 기준에 없음 | 고침 | 결정을 적고 `checked-and-landed` 항목을 더함 |
| 비밀은 "묻기"로 부족 | 고침 | 승인해도 쓰지 않고, 계획에도 값을 보이지 않음 |
| 문서 속 지시가 `description`·`paths`로 들어갈 수 있음 | 고침 | 두 값을 계획에 보임 |
| 위키는 승인, `PRODUCT.md`는 거절한 경우 | 고침 | 정책 페이지에도 새 규칙을 쓰지 않음 |
| 원본이 사라질 수 있음, 추적 중인 파일 | 고침 | 사본을 두고 사람에게 알림. 이미 git에 있는 문서는 경로만 적음 |
| `TASKS.md`의 `files:` 누락 | 고침 | 고칠 파일을 더함 |
| 반영하는 길이 계획 승인 장치를 지나감 | a, 범위를 좁힘 | 의견 셋과 검토자가 a. 쓰는 동안 작업 줄은 `In Progress`에 두어 `/pmx-status`가 봄 |
| 이미 `docs/raw/`를 쓰는 프로젝트 | 규칙을 넣지 않고 알림 | 새 파일이 조용히 커밋에서 빠지지 않게 |
| 핵심 동작이 검사되지 않음 | 한계를 적고 한 번 시험함 | 쓰기를 막는 hook은 이 작업에 비해 큼 |
| 새 스킬 없이 `pmx-run`에 종류를 더하기 (fresh) | 하지 않음 | T-136이 같은 스킬을 씀. 대신 반영은 `pmx-run`에 넘김 |

