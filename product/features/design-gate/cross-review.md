## Review (plan) 2026-12-28 08:25 design-gate

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/status.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그 관점**

- **계획 수정:** 캔버스를 읽지 못하면 새 시안이 없는 것으로 취급한다는 규칙은 기존 승인 줄만으로 화면 코드를 열 수 있어, 변경된 디자인의 재승인을 우회할 수 있다. 읽기 실패와 정상적으로 시안이 없는 상태를 구분하고, 실패 시 화면 코드와 `apply`의 판정을 어떻게 할지 명시해야 한다. `pmx-status`는 종료하지 않더라도 판정 불가를 알려야 한다.
- **계획 수정:** 승인 후 새 시안을 삭제하면 `apply` 뒤와 구별하지 못해 승인 줄만으로 열린다. 의도적으로 남긴 한계지만 핵심 성공 기준의 예외다. 적용 완료를 확인할 기록을 두거나, 최소한 삭제 시 우회 가능하다는 점을 성공 기준과 PR 검토 조건에 명시해야 한다.
- **계획 수정:** 지문에 포함할 참조 파일의 범위가 불명확하다. 중첩 CSS·스크립트 참조, 파일 삭제와 누락, 외부 파일, 순환 참조를 어떻게 처리하는지와 결정적인 지문 계산 방법을 정하고 검증 사례를 추가해야 한다.
- **계획 수정:** 같은 화면 앱에서 여러 작업이 진행 중일 때 어떤 작업의 승인과 생략 줄을 사용할지 불명확하다. 작업 선택이 없거나 모호한 경우의 동작과 테스트를 명시해야 한다.

**새 출발 관점**

- **사람의 결정 필요:** 모든 화면 앱 파일을 일괄 차단할지, 디자인 변경이 필요한 작업에만 적용할지 선택이 필요하다. 전자는 단순하고 누락이 적지만 서버 전용 Next.js 변경에도 생략 기록이 필요하다. 추천은 현재의 일괄 차단을 유지하되, 이 비용을 명시적으로 승인하는 것이다.

**구조 관점**

- **사람의 결정 필요:** 자율 작업에서 리더의 승인을 사람 승인과 같은 효력으로 둘지, 사람의 승인을 기다릴지 선택해야 한다. 추천은 현재 제안대로 진행하되 PR 표시를 병합 검토의 필수 조건으로 명시하는 것이다. 이는 “사람이 승인하기 전에는 막는다”는 요약과도 맞춰야 한다.
- **계획 수정:** 훅이 매 파일 수정마다 지문을 계산한다면 큰 디자인 자산에서 지연될 수 있다. 허용 지연과 측정 조건, 읽기 실패 시 사용자에게 보일 오류를 정해야 한다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 기획과 인수 기준만 검토함.

#### security-2: Claude sub-agent

- 고칠 것: 바뀐 디자인이 승인 줄만으로 열림(목록이 깨지거나 시안을 지우거나 작업 번호를 바꿈), 대소문자를 다르게 적은 경로, 승인 뒤에 계산한 지문, 지문의 범위, 넓은 생략 줄, 빠진 한계(기능이 없는 작업, MCP, `cp`·`mv`, 설정 파일의 종류, 안내 글만 보는 시험)
- 사람이 정할 것: 자율 작업의 디자인 승인. 추천은 리더가 승인하고 PR에 밝히며 디자인 폴더의 `AGENTS.md`에 예외를 적는 것

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 읽지 못하는 캔버스와 지운 시안이 승인 줄만으로 열림 (bugs-1, security-2) | 받음 | 지문이 있는 승인인데 시안이 없으면 이 작업이 적용한 화면(`applied`)이 있을 때만 열음. 읽지 못하면 막음 |
| 지문에 드는 파일의 범위 (bugs-1, security-2) | 받음 | 스타일이 다시 부르는 파일, 없는 파일, 서로 부르는 파일, 계산 순서를 적고 시험에 넣음. 디자인 폴더 밖의 파일은 한계로 적음 |
| 진행 중인 작업이 여럿일 때 (bugs-1) | 받음 | In Progress의 첫 작업. 기획 승인의 규칙과 같음 |
| hook이 파일마다 지문을 계산하는 시간 (bugs-1) | 받음 | 구현 뒤 재어 `progress.md`에 적음 |
| 자율 작업에서 리더의 승인 (bugs-1, security-2) | 받음 | 리더가 승인하고 PR에 밝힘. 요약과 디자인 폴더의 `AGENTS.md`에도 적음 |
| 대소문자를 다르게 적은 경로 (security-2) | 받음 | 실제 폴더의 이름으로 견줌 |
| 승인 뒤에 `key`를 돌리면 본 것과 다를 수 있음 (security-2) | 받음 | 보여 줄 때 돌리고, 그사이 달라졌으면 다시 보여 줌 |
| 생략 줄을 정해진 말로만 받기 (security-2) | 받지 않음 | 지금 쓰는 `design: <까닭>` 기록이 모두 틀린 것이 됨. 까닭이 빈 줄만 세지 않음 |
| 기능이 없는 작업, MCP와 `cp`·`mv`, 맨 위 앱의 설정 파일, 안내 글만 보는 시험 (security-2) | 받음 | 범위 밖과 결정에 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 디자인 변경이 필요한 작업에만 막기 (bugs-1) | keep | 어느 작업이 그런지 적지 않으면 지나감. 보이는 것이 바뀌지 않으면 한 줄로 엶 |

