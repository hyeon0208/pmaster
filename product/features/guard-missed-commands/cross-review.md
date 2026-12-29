## Review (plan) 2026-12-29 15:55 guard-missed-commands

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/guard.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**bugs**

- **계획에서 수정:** 옵션 값을 하위 명령으로도 읽는 규칙은 `pnpm -r run publish` 통과 조건과 충돌할 수 있습니다. `run` 이후의 스크립트 이름은 게시 하위 명령으로 판정하지 않는다는 우선순위를 명시하세요.
- **계획에서 수정:** 읽을 수 없는 패치는 프로젝트를 담지 않은 다른 폴더에서 통과하지만, 그 패치가 `..`나 절대 경로로 보호 파일을 가리킬 수도 있습니다. 의도된 한계로 명시하고 해당 사례를 검증하세요.
- **계획에서 수정:** `wrangler secret delete/bulk`와 `patch -r`은 intent에만 있고 acceptance에는 없습니다. 각각 차단 사례를 추가하세요.
- **계획에서 수정:** `--dry-run` 허용이 `wrangler deploy`에만 적용되는지 명시하세요. 예를 들어 `rollback --dry-run`이나 `deploy --dry-run --dry-run=false`의 판정도 필요합니다.

**fresh**

- **사람의 결정 필요:** 실행 도구와 옵션을 계속 열거하는 대신, 배포 권한을 별도 승인 경계로 옮기는 대안이 있습니다. 선택지는 현재 guard 확장과 권한 경계 도입입니다. **이번 버그는 guard를 확장하고**, 권한 경계 도입은 별도 검토하는 편을 권합니다.

**structure**

- **사람의 결정 필요:** 이번 계획은 보호 파일 변경 통로를 일부 허용하는 정책을 남깁니다. 읽을 수 없는 외부 패치를 넓게 차단할지, 일상 명령 호환성을 우선할지 선택이 필요합니다. 제 권고는 현재 호환성 정책을 유지하되 한계를 명시적으로 승인하는 것입니다.
- **계획에서 수정:** 이전 세션 비교의 범위와 재현 방법, 허용 가능한 실행 시간 기준을 정하세요. 개수만 기록하면 결과를 재검증하기 어렵습니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance만 검토했습니다.

#### security-2: Claude sub-agent

지적 11개(보안 5, 목표 3, 테스트 3). 내용과 결정은 아래 표에 있음. 사람의 결정이 필요한 것은 없다고 답함.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 스크립트 이름과 게시의 우선순위 (bugs-1) | 받음 | `run` 뒤는 스크립트 이름이라고 고침 1에 적음 |
| 담지 않은 폴더에서 읽을 수 없는 패치 (bugs-1) | 한계로 적음 | 다른 저장소에 주는 평소 명령과 구별할 수 없음. 독립 의견 셋이 같은 답 |
| `secret delete/bulk`, `patch -r`이 기준에 없음 (bugs-1, security-2) | 받음 | 기준에 넣음 |
| `--dry-run`의 범위 (bugs-1, security-2) | 받음 | `deploy`에 값 없이 한 번 쓴 것만 통과 |
| 이전 명령 비교의 방법과 시간 (bugs-1) | 받음 | 완료 조건에 적음 |
| `script`가 덮어쓰는 파일 (security-2) | 받음 | 고침 4와 기준에 넣음 |
| `arch -d`, `arch -c` (security-2) | 받음 | `env`의 규칙을 그대로 써서 `guard.mjs`만 고침 |
| 대상이 0개인 패치, `Index:` 줄 (security-2) | 받음 | 고침 2와 기준에 넣음 |
| `vercel <폴더>`, `docker image push` (security-2) | 받음 | 이미 막는 배포와 같은 일 |
| 무작위 시험 (security-2) | 받음 | 완료 조건에 적음 |
| 임시 폴더와 담은 폴더가 겹칠 때 (security-2) | 받음 | 담은 폴더가 우선 |
| `yarn workspaces foreach`가 intent에 없음 (security-2) | 받음 | 결정표에 적음 |
| 꼴마다 고치기 전 결과 (security-2) | 일부 받음 | 표 대신 고치기 전에 통과하던 꼴의 수를 progress.md에 적음 |
| 시간 한도 (security-2) | 받음 | 기준에 넣음 |
| `PRODUCT.md`와 부딪히지 않음 (security-2) | 확인 | 고칠 것 없음 |
| 읽을 수 없는 바깥 패치를 넓게 막을지 (bugs-1, 사람이 정할 것) | 계획대로 | 독립 의견 셋과 검토자의 권고가 같음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 배포 권한을 따로 두는 승인 경계 (bugs-1) | keep | 이번 버그는 guard를 넓혀 고침. 두 번째 막은 이미 있는 작업 T-121에서 정함 |

