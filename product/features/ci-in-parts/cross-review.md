## Review (plan) 2026-12-28 22:15 ci-in-parts

Reviewers: 2 (size normal, range default, risky: .github/workflows/ci.yml)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**bugs**

- **계획에서 수정:** 실패한 몫의 결과가 없거나 읽을 수 없을 때는 직접 실행한다는 규칙과, 실패 시 재실행 없이 NOT VERIFIED라는 규칙이 충돌합니다. **유효한 실패 결과가 있으면 NOT VERIFIED, 실패 여부를 확인할 결과가 없으면 직접 실행**으로 우선순위를 정하고 테스트하세요.
- **계획에서 수정:** “실패를 바로 알림”과 “나머지 몫이 끝난 뒤 판정”은 동시에 보장되지 않습니다. 판정 작업이 모두 완료될 때 시작한다고 고치세요.
- **계획에서 수정:** 파일 목록과 커밋 일치만으로는 각 파일의 테스트가 실제로 완료됐는지 확인하기 어렵습니다. 정상 종료와 파일별 완료 기록을 신뢰 조건에 넣고, 중단·빈 결과·중복·잘못된 몫 번호도 검증하세요.
- **계획에서 수정:** 결과 작성 파일 변경 시 직접 실행한다는 규칙에 `ci.yml`과 결과 생성·검증에 관여하는 모든 파일이 포함되는지 명시하세요. 그렇지 않으면 변경된 절차가 통과 결과를 잘못 만들 수 있습니다.

**fresh**

- **사람의 결정 필요:** 테스트를 PR에서 두 번 돌리던 관행을 한 번으로 줄일지 선택해야 합니다. 대안은 ① 한 번만 실행해 속도 우선, ② 기존 두 번 실행을 유지하면서 각각 분할해 검출 기회 보존입니다. **①을 권장**하지만 간헐적 실패 검출이 줄어드는 점을 명시적으로 승인받아야 합니다.

**structure**

- **계획에서 수정:** 결과 아티팩트에 실행 ID·커밋·몫 번호를 묶고, 재실행 시 이전 결과가 섞이지 않도록 수집 규칙을 정하세요. 실패와 직접 실행 전환 사유는 판정 로그에 남기고, 머지 후 PR에서 전체 소요 시간과 각 몫의 시간을 비교하세요.
- **사람의 결정 필요:** 결과 수집 장애 시 두 판정 작업이 각각 전체 테스트를 재실행할지, 검사 실패로 처리할지 선택해야 합니다. 가용성을 위해 **재실행을 권장**합니다. 다만 장애 시 시간과 실행 비용이 늘어납니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 계획과 수용 기준만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 실패와 직접 돌리기의 순서 (bugs-1) | 받음 | 읽을 수 있는 실패가 먼저, 나머지는 직접 돌림 |
| "바로"가 아니라 4대가 모두 끝난 뒤 (bugs-1) | 받음 | 글을 고침 |
| 끝까지 돌았는지, 겹침, 잘못된 번호 (bugs-1) | 받음 | 믿는 조건과 parts-only-sure에 넣음 |
| ci.yml과 불러 쓰는 파일도 목록에 (bugs-1, security-2) | 받음 | 두 스크립트는 Node 모듈만 불러 씀 |
| 결과를 커밋에 묶고 다시 돌리면 덮어쓰기 (bugs-1, security-2) | 받음 | 파일 내용의 git tree로 묶음. 실행 번호는 넣지 않음: 내용이 같으면 결과도 같은 것을 말함 |
| 두 워크플로가 서로를 멈춤 (security-2) | 받음 | 이름에 워크플로를 넣음 |
| 멈춘 CI에서 판정 작업이 도는 것 (security-2) | 받음 | always()가 아니라 !cancelled() |
| GITHUB_ACTIONS는 누구나 켤 수 있음 (security-2) | 받음 | last-verified.json에 남기지 않음 |
| 이 PR에서는 확인되지 않음 (security-2) | 받음 | 머지 뒤 main의 CI에서 확인하고, 안 되면 되돌리는 PR |
| 동시에 도는 작업 한도 (security-2) | 받음 | 달라지는 점에 적음. 한 번에 도는 것은 PR마다 최대 7개 |
| 결과를 못 받으면 직접 돌림 (bugs-1) | 받음 | 검토자의 추천과 같음 |
| main의 필수 검사가 비어 있음 (security-2) | 사람이 정함: 그대로 둠 (hyeonjun, 2026-12-28) | GitHub API로 확인함. 이 작업의 범위 밖 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 두 판정 작업이 각각 나눠 돌려 두 번 실행을 지킴 (bugs-1) | keep: 한 번으로 (hyeonjun, 2026-12-28) | main에 머지된 뒤 한 번 더 돎 |

