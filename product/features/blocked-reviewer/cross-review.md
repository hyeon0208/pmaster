## Review (plan) 2026-12-29 16:45 blocked-reviewer

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/auto/review.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### 버그 관점

**계획에서 수정**

- **“왜 막혔는지”를 항상 알 수 없습니다.** 처음 보는 오류도 막힘으로 분류하면서 도구별 거절 이유를 요구합니다. 원인을 확인할 수 없는 경우에는 “도구 오류, 원인 불명”으로 보고하도록 정하세요. 원문에 Bash 명령이 섞일 가능성도 있으므로 명령을 제외한 안전한 정보만 남겨야 합니다.
- **오류 판정의 범위가 불명확합니다.** 비대상 도구인 ToolSearch만 오류가 난 경우에도 “오류가 하나라도 있음”에 해당하는지 정해야 합니다. 커밋 열람 도구의 오류만 판정에 포함한다고 명시하고 대조 사례를 추가하세요.
- **`Exit code` 판정이 모호합니다.** `is_error: true`와 `Exit code`가 함께 있을 때의 우선순위와 결과가 문자열이 아닐 때의 처리가 빠져 있습니다. 실제 결과 형식에 맞춰 명시하고 테스트하세요.

### 새 출발 관점

**사람의 결정 필요**

- **도구를 전혀 호출하지 않은 답을 계속 셀지 선택이 필요합니다.** 선택지는 ① 현재처럼 diff가 지시문에 있으므로 센다, ② 실제 열람 증거가 없으면 세지 않는다입니다. **①을 권장합니다.** 이번 장애를 좁게 해결하며 기존 검토 방식도 유지합니다. 다만 지시문에 대상 커밋의 충분한 diff가 항상 제공되는지는 확인해야 합니다.

### 구조·운영 관점

**계획에서 수정**

- 한도 후 재개와 재검토는 다릅니다. **한 검토자의 이어진 세션만 호출을 합산하고, 재검토는 독립적으로 판정**한다고 명시하세요. 재검토도 막히면 더 재시도하지 않고 보류하는 결과까지 검증해야 합니다.
- 진행 줄·보고서에 남길 정보의 경계를 정하세요. 검토자 식별자, 도구명, 안전하게 분류한 사유는 남기되 Bash 명령과 이를 포함할 수 있는 원문은 저장하지 않는 사례가 필요합니다.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent 및 acceptance 기준만 검토.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 막힌 까닭을 알 수 없는 오류의 처리와 원문 (bugs-1, security-2) | 받음 | 아는 꼴이 아니면 정해진 말만 남김. `blocked-told`에 더함 |
| 어떤 도구의 오류를 세나 (bugs-1, security-2) | 받음 | 커밋을 보는 도구만. 대조 사례를 더함 |
| `Exit code`와 결과의 꼴 (bugs-1, security-2) | 받음 | Bash에만 두고, 결과가 없으면 실행되지 않은 것 |
| 이어 간 세션과 다시 검토의 구분 (bugs-1) | 받음 | 이어 간 세션만 합침 |
| `date`만 통과한 검토자 (security-2) | 받음 | `date`·`pwd`·`echo`뿐인 명령은 본 것이 아님 |
| 리더가 guard를 느슨하게 할 유인 (security-2) | 받음 | 리더의 글에 금지와 BLOCKED를 적음 |
| 고치기 전에도 통과하는 단계, `-ge 1` (security-2) | 받음 | 모든 사례에서 ok false를 보고, 테스트 수를 올림 |
| 최종 점검의 "모두 막혔으면"이 모호함 (security-2) | 받음 | "막힌 검토자 때문에 답이 모자라면"으로 |
| 위키의 규칙과 다름 (security-2) | 받음 | 결정표와 위키에 예외와 순서를 적음 |
| 다시 해도 막히면 바로 보류 (security-2) | 받지 않음 | 의견 셋이 리더에게 알리는 쪽. 이 변경이 원인이 아니면 리더의 BLOCKED로 바로 보류됨 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 도구를 부르지 않은 답도 세지 않음 (bugs-1) | keep | 막힌 것이 아니고 diff가 지시문에 있음. 기록 246개 가운데 없었음 |

