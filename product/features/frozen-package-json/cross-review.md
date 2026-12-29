## Review (plan) 2026-12-29 10:15 frozen-package-json

Reviewers: 2 (size tiny, range default from the autonomous run's start screen, risky: scripts/lib/auto/main.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그 관점**

- **계획에서 수정:** 고정 명령이 이미 같으면 링크를 유지한다는 범위 밖 항목이, 링크일 때 항상 일반 파일이어야 한다는 첫 번째 수용 기준과 충돌합니다. 첫 기준을 “내용이 달라 쓰기가 필요한 경우”로 한정하고, 같은 경우 링크를 유지한다는 사례를 추가하세요.
- **계획에서 수정:** 읽을 수 없는 파일에 권한 오류 등 실제 읽기 실패가 포함되는지 불명확합니다. 링크 확인·읽기·JSON 검증에서 예상되는 실패를 `NOT VERIFIED`로 처리하도록 명시하고, 가능한 환경에서 읽기 실패도 검증하세요.
- **계획에서 수정:** 문제 설명은 작업을 되돌리고 다른 작업은 계속한다고 하지만 수용 기준은 검사 함수의 반환값만 확인합니다. 호출 경로에서 해당 작업의 처리와 다른 작업의 계속 진행, 최종 점검 결과를 확인하는 기준을 추가하세요.
- **계획에서 수정:** 없는 `package.json`은 “건너뜀”과 “지금처럼 검사”로 표현이 다릅니다. 기존에 무엇을 건너뛰고 어떤 검사를 실행하는지 하나로 명확히 쓰세요.

**새 출발 관점**

- **사람의 결정 필요:** 매번 파일을 교체하는 대신 별도 임시 작업 공간에서 고정 명령을 실행하는 대안도 있습니다. 다만 기존 흐름과 변경 범위를 고려하면 **현재의 새 파일 쓰기 방식**을 권합니다.

**구조 관점**

- **계획에서 수정:** 링크가 폴더 밖을 가리킬 때 읽기는 허용하고 쓰기만 막는다는 정책을 명시하세요. 이는 외부 내용을 검사 입력으로 받아들이는 결정이므로 보안 경계를 설명해야 합니다.
- **계획에서 수정:** 실패 사유를 기존 결과 형식으로 전달한다는 점 외에 별도 로그·알림 요구는 제시되지 않았습니다. 새 운영 동작이 필요한지 판단할 근거는 부족합니다.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 첫 기준이 "이미 같으면 링크를 둠"과 부딪힘 (bugs-1) | 받아들임 | 기준을 명령을 바꾼 커밋으로 좁힘 |
| 읽기 실패의 범위가 불명확 (bugs-1) | 받아들임 | 확인하고 읽는 동안의 실패를 모두 같은 결과로 함. 권한 오류는 git이 만들지 못해 시험하지 않음 |
| 부르는 쪽까지 확인하는 기준 (bugs-1) | 받지 않음 | 돌려주는 값의 꼴이 검사 실패와 같고, 그 뒤의 처리는 지금의 실행기 테스트가 봄 |
| 없는 파일의 표현이 두 가지 (bugs-1) | 받아들임 | 표의 한 줄로 정함 |
| 폴더 밖을 읽는 것을 명시 (bugs-1) | 읽지 않고 실패로 함 | 커밋에 없는 내용으로 판정하면 머지되는 것과 검사한 것이 다름 |
| `package.json`을 지운 커밋도 고정한 명령이 빠짐 (security-2) | 받아들임 | 코드에서 확인함(`checks.mjs`의 `rootScripts`). 같은 규칙이고 조건 하나임. 의견 하나도 같은 것을 말함 |
| 최종 점검의 까닭이 남지 않음 (security-2) | 받아들임 | `keepCheck`로 로그를 남김 |
| "폴더 안"의 기준 (security-2) | 받아들임 | 커밋의 보통 파일을 상대 경로로 바로 가리킬 때만 받음 |
| 배열과 `null`, 내용 유출 시험 (security-2) | 받아들임 | 완료 기준과 테스트에 넣음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 고정 명령을 다른 임시 폴더에서 돌림 (bugs-1) | keep | 검사는 이미 임시 폴더에서 돌고, 검토자도 지금 방법을 권함 |

