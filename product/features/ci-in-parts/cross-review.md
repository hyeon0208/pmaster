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

## Review (code) 2026-12-28 23:00 ci-in-parts

Reviewers: 2 (size normal, range default, risky: .github/workflows/ci.yml)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Codex subscription (codex) |  |

### Opinions

#### fresh-2: Codex subscription (codex)

- **신뢰 경계가 깨집니다** — `scripts/lib/verify/suite-parts.mjs`의 `takeParts`: 결과가 4개인지와 몫 번호가 1~4인지 확인하지 않습니다. 예를 들어 `of: 1`인 성공 결과 하나에 모든 파일의 통과 기록이 있으면 받아들입니다. 판정 작업의 성공이 4대의 완료를 보장하지 못합니다. 새로 설계한다면 결과 파일에 적힌 몫 수를 신뢰하지 않고, CI가 정한 고정된 네 몫과 각각의 배정 범위를 검증하는 판정 구조가 적합합니다.

- **테스트가 다른 컴퓨터의 결과 재사용을 검증하지 못합니다** — `scripts/test/ci-in-parts.test.mjs:42`: 모든 몫과 판정을 같은 임시 디렉터리에서 실행합니다. 실제 CI에서는 각 작업의 절대 경로가 다를 수 있는데, 판정 코드는 테스트 파일의 `realpath`를 결과 기록과 비교합니다. 경로가 다르면 항상 직접 재실행하여 시간 단축이 사라질 수 있습니다. 독립된 작업 디렉터리에서 결과를 생성하고 판정하는 테스트가 필요합니다.

- **생성된 프로젝트 CI의 기존 동작이 보존되는지 검증이 부족합니다** — `scripts/test/ci-in-parts.test.mjs:164`, `scripts/lib/install/install.mjs:210`: 마커 제거 로직을 일반 블록까지 확장했지만, 테스트는 선택한 문자열과 작업 이름만 확인합니다. 기존 단계가 누락되거나 YAML 구조가 달라져도 통과할 수 있습니다. 변경 전 생성 결과와 의미적으로 비교하는 테스트가 필요합니다.

검토 자료: 제공된 intent, acceptance, diff, ADR 및 신규 파일. 사용한 에이전트·플러그인·스킬: 없음.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 몫의 번호가 1부터 끝까지인지 보지 않음 (fresh-2) | 받음 | 번호를 하나씩 확인하고 테스트를 더함. 몫의 수를 4로 못박지는 않음: 몇으로 나눴든 모든 테스트 파일에 통과한 기록이 있어야 하고, ci.yml을 바꾼 PR의 결과는 쓰지 않음 |
| 다른 작업의 절대 경로가 다를 수 있음 (fresh-2) | 거절 | GitHub의 작업 폴더는 두 판정 작업의 기록 모두 `<runner의 홈>/work/pmaster/pmaster`로 같음. 다르면 직접 돌릴 뿐이고 까닭이 보고에 나옴 |
| 멈춘 테스트를 끊는 장치가 없음 (bugs-1) | 받음 | 몫을 20분에 끊음. suite-part.mjs에 따로 제한을 두지는 않음: 결과가 없으면 verify가 직접 돌려 멈춘 것의 이름을 알림 |
| 거짓 결과로 scripts/land를 통과함 (bugs-1) | 받음 | land가 verify에 결과 폴더를 넘기지 않음. 테스트를 더함 |
| 테스트가 결과 파일의 실패를 통과로 고침 (bugs-1) | 받음 | GitHub가 말하는 작업의 결과가 성공일 때만 통과를 받음. 재현을 테스트로 더하고 intent와 ADR의 문장을 고침 |
| 다른 프로젝트의 CI 파일이 그대로인지 (fresh-2) | 받음 | 표시를 지운 결과를 글자까지 견주는 테스트를 더함. 스택 조합 4가지의 결과가 전과 바이트까지 같은 것은 따로 확인함 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 결과 파일의 몫 수를 믿지 않고 고정된 네 몫을 검증 (fresh-2) | keep | 위와 같음. 수를 두 곳(ci.yml과 verify)에 적으면 바꿀 때 어긋남 |

#### bugs-1: Claude sub-agent

3건, 모두 재현함: ① [높음] 멈춘 테스트를 끊는 제한이 `suite-part.mjs`와 `tests` 작업에 없어 판정 작업이 몇 시간 기다릴 수 있음 ② [중간] 손으로 쓴 결과와 두 변수로 `scripts/land`가 VERIFIED를 받음 ③ [중간] PR의 테스트가 결과 파일의 `exit`를 0으로 고치면 verify가 통과로 봄. 제안: `needs.tests.result`를 넘겨 성공일 때만 받기
