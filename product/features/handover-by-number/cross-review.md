## Review (plan) 2026-12-28 15:13 handover-by-number

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/auto/words.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그 관점**

- **계획에서 수정:** hook이 기록할 “제목이 나왔는지”의 기준이 불명확합니다. main의 제목을 모르는 상태에서 요청 목록의 제목과 대화 내용을 어떻게 비교하고 명령에 전달할지 정해야 합니다. 제목이 없거나 번호와 다른 제목이 붙은 경우도 검증 기준에 넣으세요.
- **계획에서 수정:** 번호와 제목이 모두 나온 경우의 우선순위가 모호합니다. 번호가 대화에 나왔지만 요청 목록에 다른 제목이 붙었다면 맡기는지 명시하고 테스트하세요.
- **계획에서 수정:** main을 받거나 `TASKS.md`를 읽는 데 실패했을 때의 동작이 없습니다. 오래된 목록을 최신 main으로 취급하지 않도록 실패 결과와 사용자에게 보여줄 까닭을 정하세요.

**새 출발 관점**

- **사람의 결정 필요:** main 전용 작업까지 “전부”에 포함하면 번호 누락 수정보다 실행 범위가 넓어집니다. 선택지는 ① 번호 지정만 고치기, ② 현재 계획대로 “전부”도 확장하기입니다. 사고 방지를 우선해 **①을 권장**합니다. “전부” 확장이 의도된 요구라면 ②를 선택하면 됩니다.

**구조 관점**

- **계획에서 수정:** 대화에서 확인된 근거를 hook에서 명령으로 넘기는 형식과, 기존 호출·이미 대기 중인 실행과의 호환 방식을 명시하세요. 형식 변경은 되돌리기 어려운 계약이 될 수 있습니다.
- **계획에서 수정:** 이미 실행 중인 경우 마지막으로 받은 main을 사용한다는 범위 밖 설명을 검증 기준에도 반영하세요. 최신 GitHub main을 항상 확인한다는 첫 수용 기준과 구별해야 합니다.

사용: 독립 리뷰, 에이전트·플러그인·스킬 없음. 참고: 제공된 intent 및 acceptance 기준만 사용.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 제목이 나왔는지의 기준, 번호와 제목이 다를 때 (bugs-1, security-2 1) | accepted | 목록의 제목이 대화에 나왔는데 main의 그 번호와 다르면 뺌. 표와 완료 기준에 넣음 |
| main을 받지 못했을 때와 줄을 설 때의 까닭 (bugs-1, security-2 4) | accepted | 마지막으로 받은 main에서 찾고, 새것은 보지 못했다고 말함 |
| hook에서 명령으로 넘기는 형식의 호환 (bugs-1) | rejected | 맡기는 명령이 한 번 읽고 지우는 5분짜리 파일이고 둘 다 같은 폴더의 코드임. 줄 선 작업의 파일 형식은 바뀌지 않음 |
| "전부"가 실제로는 고쳐지지 않음 (security-2 2) | accepted | 명령이 스스로 더하지는 않음(고른 까닭이 없음). 스킬이 main의 TASKS.md도 읽게 함 |
| main에서 끝난 작업을 다시 맡음 (security-2 3) | accepted | main에서 끝났으면 뺌. 처음에는 폴더에 남아 있는 것을 다음 작업으로 미뤘다가 1회차 코드 검토 뒤 함께 고침 |
| 스킬을 확인하는 단계 (security-2 5) | accepted | number-skill 항목을 더함 |
| 고치기 전에도 통과하는 단계 (security-2 6) | accepted | 항목마다 고치기 전에 실패하는 단계가 있게 묶음 |
| "전부"에 main에만 있는 작업을 넣을지 (security-2, 사람의 결정) | accepted | decide에서 세 의견이 모두 넣자고 함. main에서 찾았다고 표시함 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| "전부"는 넓히지 않고 번호 지정만 고침 (bugs-1) | keep | 정책이 "`TASKS.md`의 남은 작업"이고 같은 누락이 남음. 목록에 적힌 것만 맡으므로 넓어지는 것은 작음 |

