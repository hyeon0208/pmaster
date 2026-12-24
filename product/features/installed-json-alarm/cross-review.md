## Review (plan) 2026-12-24 19:15 installed-json-alarm

Reviewers: 1 (size normal, range 1 from --reviewers)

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
| 2번 기준: 보고된 줄은 `scripts/check-secrets`의 출력으로 알 수 없음 (bugs-1, 중요) | 받음 | 출력은 건수뿐임을 확인. 같은 커밋의 JSON 보고서로 줄을 비교하게 고침 |
| 2번 기준: "파일 이름 아래의 64자 16진수"가 모호함 (중요) | 받음 | `secret`이 든 이름이면 찾고 평범한 이름이면 전에도 못 찾음을 확인. 이름을 정해 적음 |
| 막힌 연결 PR의 `.gitleaksignore` 방법: 값이 보이지 않고 squash 뒤 다시 걸림 (중요) | 받음 | 커밋 번호에 묶인 값임을 확인. 다시 연결을 권장으로 바꾸고 값을 보는 명령과 한계를 적음 |
| 기록을 날것으로 비교하는 기존 테스트 9줄이 빠짐 (중요) | 받음 | 9줄을 확인. 기대값을 고치고 도우미로 가리지 않기로 적음 |
| 비교표의 "`.gitleaks.toml`과 상관없음"은 틀림 (작음) | 받음 | 64자 16진수를 모두 잡는 자기 규칙이면 두 꼴 모두 142건. 한계로 적고 1번 기준의 규칙을 정함 |
| 3번 기준에 merge가 없고 1번의 업데이트가 옛 꼴에서 시작한다고 적혀 있지 않음 (작음) | 받음 | 두 기준의 단계에 더함 |
| 무작위 값은 0.3% 안 잡힘 (작음) | 받음 | 실행할 때 조립하는 정해진 값으로 적음 |
| gitleaks가 없으면 건너뛰어 통과로 보임 (작음) | 받음 | CI에서는 실패하게 적음 |
| 막힌 사람이 볼 안내의 자리가 없음 (작음) | 받음 | CHANGELOG에 적기로 하고 TASKS의 files에 더함 |
| 다음 릴리스를 T-138 뒤로 할지 (중요) | 사람에게 물음 | v2.0.0 뒤 `scripts/check-secrets`가 두 번 바뀐 것을 확인. T-138를 먼저 넣기를 추천 |
| 지문의 꼴 (중요, 되돌리기 어려움) | 사람에게 물음 | `sha256:`을 추천 |

## Review (code) 2026-12-24 21:26 installed-json-alarm

Reviewers: 1 (size normal, range 1 from --reviewers)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

Not used (more models than seats): Codex subscription

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 업데이트를 revert하면 옛 꼴의 줄이 새 커밋에 들어가 PR과 push 검사에도 걸리는데, 문서는 걸리지 않는다고 적음 (bugs-1, 작음) | 받음 | 맞음. 코드는 그대로 두고 `docs/topics/pmx-update.md`, `docs/adr/0029`, intent의 문장을 고침 |

