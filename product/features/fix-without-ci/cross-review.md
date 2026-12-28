## Review (plan) 2026-12-28 21:08 fix-without-ci

Reviewers: 2 (size small, range default, risky: scripts/lib/auto/main.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### bugs

- **계획에서 수정:** `critical-goes-now`는 CI가 실패했다는 말을 금지하지만, `known-failure-told`는 진행 중인 검사와 함께 이미 실패한 검사가 있으면 실패 로그를 전달하도록 합니다. 전자는 **알려진 실패가 없는 경우**로 한정하고, 실패가 있으면 해당 검사만 실패로 보고 나머지는 진행 중이라고 명시하세요.
- **계획에서 수정:** 조기 반환 조건이 “검토가 모두 끝나고 열린 치명적 지적이 있을 때”인데, 수용 기준은 치명적 지적이 나오자마자 반환하는 것으로도 읽힙니다. 여러 검토 중 하나만 끝난 상태에서는 기다리고, 모두 끝난 뒤 열린 지적을 판정하는 사례를 추가하세요.
- **계획에서 수정:** 서로 다른 지적 3회만으로는 “같은 문제 3번이면 보류” 규칙을 검증할 수 없습니다. 같은 지적이 3회 반복되면 CI 진행 여부와 관계없이 보류되는 사례도 추가하세요.

### fresh

- **담당자 결정 필요:** 버린 커밋의 CI 결과를 완전히 무시할지, 나중에 실패하면 참고 정보로 알릴지 선택해야 합니다. 전자를 권장합니다. 변경 범위가 작고, 다음 커밋의 CI가 동일한 문제를 재현하면 잡을 수 있습니다. 다만 일시적인 실패는 놓칠 수 있습니다.

### structure

- **계획에서 수정:** 기존 승인 기준인 “CI 실패 로그와 검토 지적을 한 번에 전달”에 예외가 생깁니다. 기존 기준을 어떤 조건에서 대체하는지 명시하고 함께 갱신 대상으로 지정하세요. 기존 테스트가 통과한다는 사실만으로 기준 변경이 승인되지는 않습니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent 및 acceptance 문서만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| critical-goes-now를 알려진 실패가 없을 때로 (bugs-1) | 받음 | known-failure-told와 엇갈렸음 |
| 검토자가 모두 답한 뒤에만 (bugs-1) | 받음 | 단계로 더함 |
| 같은 지적 3번이면 보류됨도 확인 (bugs-1, security-2) | 받음 | open-ci-not-counted의 단계로 더함 |
| 기존 기준 ci-with-review의 글도 고침 (bugs-1) | 받음, 사람이 승인 | 명령은 그대로 두고 단계의 글만 |
| 반박하면 같은 커밋을 다시 검토함 (security-2) | 받음 | main.mjs의 되돌리는 글로 확인. 단계로 더함 |
| 도는 run의 로그는 gh가 주지 않음 (security-2) | 받음 | 이름은 언제나, 로그는 줄 때만. 도는 CI가 없어 GitHub에서 직접 시험하지는 못함 |
| 끝나지 않음의 정의, 견주는 글에서 빼기 (security-2) | 받음 | 결정표에 적음 |
| 멈춘 테스트는 구현 전 실패가 아님 (security-2) | 받음 | red.mjs의 judgeRun으로 확인. 테스트에 짧은 제한 |
| 새 기준을 더할 수 있는 때 (security-2) | A, 사람이 승인 | 더하기만 되고, 일찍 닫으면 갈라진 버그가 보류됨 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 앞 커밋의 CI가 나중에 실패하면 참고로 알리기 (bugs-1) | keep | 다음 커밋의 CI가 다시 잡음. 검토자도 무시를 권함 |

## Review (code) 2026-12-28 21:22 fix-without-ci

Reviewers: 2 (size normal, range default, risky: scripts/lib/auto/ci.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Codex subscription (codex) |  |

### Opinions

#### fresh-2: Codex subscription (codex)

- **구조 — 같은 지적의 집계가 CI 실패에 가려집니다.** `scripts/lib/auto/main.mjs:2058`에서 CI가 실패한 회차는 지적 대신 `ci: failure`만 셉니다. 같은 치명적 지적이 세 번 열려 있어도 중간 한 회차에 CI가 실패하면 지적의 반복 횟수가 누락됩니다. 승인된 결정표의 “실패한 CI와 되풀이되는 지적은 셈”과 다릅니다. CI 실패와 열린 지적을 각각 독립된 문제로 집계하는 구조를 제안합니다.

- **테스트 — 위 조합을 검증하지 않습니다.** `scripts/test/auto-fast.test.mjs`의 `open-ci-not-counted` 테스트는 열린 CI 상태만 바꾸고 실패 상태를 섞지 않습니다. 같은 지적이 유지되는 세 회차 중 한 회차에 CI가 실패해도 세 번째에 보류되는 행동을 검증할 필요가 있습니다.

- **테스트 — 두 검토자의 완료 순서를 실제로 확인하지 못합니다.** `scripts/test/auto-fast.test.mjs`의 두 검토자 테스트에서 가짜 검토자는 답변 출력 직전에 `review`를 기록하지만, 지연되는 검토자는 `sleep` 후에 기록합니다. 이 기록은 검토 결과가 실행기에 수집됐음을 증명하지 않습니다. 두 번째 검토자가 응답하기 전에는 리더가 호출되지 않는지, 응답을 제어하는 동기화 지점으로 확인하는 편이 확실합니다.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent, acceptance, diff 및 AGENTS 지침만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| CI 실패와 열린 지적을 따로 셈 (fresh-2) | 받음 | 한 회차의 CI 실패가 지적의 횟수를 가렸음 |
| 가운데 회차만 CI가 실패하는 테스트 (fresh-2) | 받음 | open-ci-not-counted에 더함 |
| 두 검토자의 순서를 동기화 지점으로 확인 (fresh-2) | 받지 않음 | 늦는 검토자는 1초 쉰 뒤에 기록하고 답함. 먼저 불린 리더는 그 기록보다 앞에 나와 테스트가 실패함 |
| 이미 끝난 CI 실패를 다시 읽다 잃음 (bugs-1) | 받음 | 끝난 결과가 있으면 그것을 씀. known-failure-told에 테스트를 더함 |
| 지적별로 세기가 고정 검사 쪽에도 적용됨 (bugs-1) | 받음 | 승인된 기획대로 CI만으로 판정하는 변경에만 적용 |
| 로그가 없는 까닭을 단정함 (bugs-1) | 받음 | "GitHub gave no log"와 그럴 수 있는 까닭만 적음 |
| 이미 끝난 결과가 `missing`·`none`이면 늦게 뜬 실패를 놓침 (bugs-1, 재검토) | 받음 | `success`·`failure`만 그대로 쓰고 나머지는 다시 읽음 |
| 지적이 있는 회차에는 다른 관문 이유를 세지 않음 (fresh-2, 재검토) | 그대로 둠 | 지적이 매번 달라지는 동안만이고 머지는 막혀 있음. 작업의 4시간 제한이 있음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| CI 실패와 지적을 독립된 문제로 세는 구조 (fresh-2) | change now | 위 첫 줄과 같음 |

