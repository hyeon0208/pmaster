## Review (plan) 2026-12-28 00:49 final-check-red-tests

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/review/lineup.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그 관점**

- **계획에서 수정:** 설치 기준의 범위가 충돌합니다. 요약은 연결한 프로젝트의 `AGENTS.md` 전체가 영어라고 하지만, acceptance는 추가된 pmaster 규칙만 검사합니다. 기존 사용자 내용까지 바꾸는 작업은 제시되지 않았으므로, 요약과 설명을 **생성 파일 전체 및 연결 시 추가되는 규칙**으로 명확히 구분하세요.
- **계획에서 수정:** 부분 테스트 명령만 있어 “전체 테스트가 다시 통과한다”는 성공 기준을 검증하지 못합니다. 최종 검증에 `npm run test:scripts`를 추가하고, 기존 검사를 완화하지 않았는지도 변경 내용으로 확인하세요.
- **계획에서 수정:** 안내 줄에 한글이 없다는 조건만으로 영어임을 보장할 수 없습니다. 영어 문장과 `pmx-auto`의 구체적인 맡기기 절을 확인하도록 테스트 기준을 명시하세요. 또 “어느 언어든”이 사용자 요청의 언어를 뜻함을 분명히 해야 합니다.

**새 관점**

- **사람의 결정 필요:** 특정 파일을 위험 목록에 추가하는 대신, 대화 기록 판정에 영향을 주는 파일군을 분류하는 방식도 가능합니다. 선택지는 **이번 파일만 추가**하거나 **파일군 분류를 별도 작업으로 설계**하는 것입니다. 현재 버그 범위가 좁으므로 이번에는 파일만 추가하는 쪽을 권합니다.

**구조 관점**

- **계획에서 수정:** 위험 분류가 실제로 검토자 수에 어떻게 반영되는지와 기존 분류 테스트가 그 동작까지 확인하는지 명시하세요. `riskyPath` 반환값만 확인하면 “검토자 1명에서 2명”이라는 운영 효과는 검증되지 않습니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 새로 만든 파일 전체와 연결할 때 더하는 규칙을 구분 (bugs-1) | 받아들임 | 두 테스트가 보는 범위가 다름. intent와 기준의 글을 고침 |
| 전체 테스트를 완료 기준에 (bugs-1) | 받지 않음 | `scripts/verify`가 이미 전체를 돌리고, 기준은 좁게 두는 규칙임. 자율 작업에서는 PR의 CI가 돌림 |
| 한글이 없는 것만으로는 부족 (bugs-1) | 받아들임 | `handover-steps`가 스킬 경로, 절 이름, "autonomous work", "in any language", "no question, no start screen"도 봄 |
| 검토자 수가 정말 바뀌는지 (bugs-1) | 이미 있음 | 같은 `risky-paths` 테스트가 위험한 파일의 변경에서 `scripts/review`의 인원을 셈 |
| `handover-pointer-english`가 전부터 통과 (security-2) | 받아들임 | 검토자가 볼 때 테스트가 아직 바뀌기 전이었음. 바뀐 테스트가 실패하는 것을 확인했고 기준과 함께 커밋함 |
| 보통 목록에 넣어도 통과 (security-2) | 받아들임 | 테스트의 위험한 파일 목록에 적음 |
| `AGENTS.md`의 "부르는 말은 원래 언어"와 충돌 (security-2) | 받아들임 | 결정의 까닭을 intent에 적음 |
| 위험한 작업의 설명을 맞춤 (security-2) | 받아들임 | 주석, `autonomous-review.md`, `autonomous-merge.md` |
| 예문을 정해 둠 (security-2) | 받아들임 | 스킬에 있는 문장을 씀 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 파일 하나가 아니라 대화 기록 판정에 영향을 주는 파일군을 분류 | keep | 그런 파일은 `scripts/lib/auto/`(이미 위험)와 이것뿐임. 새 검사 파일은 테스트가 분류하게 함 |

#### security-2: Claude sub-agent

기획에서 고칠 것 5개(위 표의 security-2), 사람이 정할 것 없음. 위험한 작업으로 보는 것이 맞고, 예문을 바꿔도 시작 권한은 넓어지지 않는다고 봄.
