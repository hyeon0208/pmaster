## Review (plan) 2026-12-29 10:59 red-copy-limit

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/verify/red.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### 버그 관점

**계획에서 수정**

- **보안 목표와 선별 규칙이 충돌합니다.** git에 없는 `uploads/`의 평범한 이름 파일은 가져오므로, 그 안의 이름을 알 수 없는 인증 파일도 복사될 수 있습니다. “빌드 결과만”, “인증 파일이 복사되지 않는다”는 표현을 실제 보장 범위로 좁히고, 이 사례를 수용 기준에 명시하세요.
- **링크가 선별 규칙을 우회할 수 있습니다.** 링크 자체와 링크 대상 중 무엇을 검사하고, 패키지 밖이나 인증 파일을 가리키는 링크를 어떻게 처리할지 정하세요. 해당 사례를 수용 테스트에 추가하세요.
- **복사 실패와 읽기 실패의 결과가 불명확합니다.** 일반 복사 실패는 INCONCLUSIVE인데 읽지 못한 파일은 생략합니다. 전용 종료 코드가 생략을 나타내는지, 다른 오류는 어떻게 구분하는지와 각각의 기준 실행 여부를 명시하세요.
- **제한 범위가 불완전합니다.** 목록 작성이 복사 프로세스 밖에서 오래 걸리거나 멈추면 10분 제한과 SIGTERM 보장이 적용되지 않을 수 있습니다. 목록 작성부터 종료까지의 제한·신호 처리 범위를 명시하세요.

### 새 출발 관점

**사람의 결정 필요**

- 모든 패키지를 추론해 복사하는 대신, **빌드 출력 경로를 명시적으로 지정**하거나 임시 작업 공간에서 빌드하는 선택지가 있습니다. 전자는 설정 부담이 있고 후자는 실행 시간이 늘 수 있습니다. 보안 보장이 중요하다면 명시적 출력 경로를 추천합니다.

### 구조·운영 관점

**계획에서 수정**

- 전체 패키지에 10분을 적용하면서 실패 이유에 “파일이 많은 패키지부터” 적는 기준이 불명확합니다. 집계 기준과 정렬 방식을 정하고, 시간 초과와 일반 복사 오류 각각의 진단 결과를 테스트하세요.

검토에는 제공된 문서만 사용했습니다. 에이전트·플러그인·스킬 및 외부 참고 자료는 사용하지 않았습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| "인증 파일이 복사되지 않는다"가 실제 보장보다 넓음 (bugs-1) | 받음 | 기준과 한 장 요약에 "낱개 파일, 그리고 이름으로 알아볼 수 있는 것"이라고 적음. 평범한 이름의 데이터 파일은 범위 밖에 이미 있음 |
| 링크가 규칙을 지나칠 수 있음 (bugs-1) | 받음 | 링크는 링크로만 옮기고 가리키는 내용은 읽지 않음(git도 링크 너머를 목록에 넣지 않음). 링크의 이름에도 같은 규칙. intent와 테스트에 넣음 |
| 읽지 못한 파일과 다른 복사 실패의 구분 (bugs-1) | 받음 | 종료 코드 20은 "읽지 못한 파일을 두고 옴"이라 기준을 돌리고, 나머지는 INCONCLUSIVE라고 intent에 적음 |
| 목록 만들기는 제한 밖 (bugs-1) | 일부 받음 | 목록은 git이 만들고 3만 개에서도 짧음(구현 뒤 잼). 제한은 복사에만 준다고 범위 밖에 적음 |
| 두 테스트가 고치기 전에 실패가 아니라 멈춤이 됨 (security-2) | 받음 | 멈추는 복사를 15초로 두고, 그 장치는 자식 프로세스에만 걸림. 고치기 전에는 기준이 돌거나 7초를 넘겨 실패함 |
| 끝나지 않는 파일을 만드는 방법이 없음 (security-2) | 받음 | `NODE_OPTIONS`로 정한 이름의 파일을 복사할 때만 기다리게 함. 가짜 git보다 실제 경로를 더 많이 거침 |
| 두고 올 이름이 정해지지 않음 (security-2) | 받음 | 목록을 intent에 적고 테스트가 하나씩 봄 |
| 경로를 명령에 넣는 방법 (security-2) | 받음 | 환경 변수와 NUL로 나눈 목록이라고 적음 |
| 복사 실패의 단계가 없음, "몇 초" (security-2) | 받음 | `copy-cut`에 단계를 더하고 7초로 적음 |
| 맞는 실패가 느는데 맡을 작업이 없음 (security-2) | 받음 | Q4로 의견을 물어 화면에 알리기로 하고 `kept-told`를 더함. T-168 언급을 고침 |
| `uploads/`의 파일 (security-2) | 그대로 | Q5, 의견 셋이 같음. 한계를 변경 기록에도 적음 |
| 까닭에 적는 패키지의 순서 (bugs-1) | 받음 | 가져올 파일 수가 많은 순서로 셋까지라고 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 빌드 출력 경로를 설정에 적게 하기 (bugs-1) | keep | 모든 프로젝트에 새 설정을 시키게 됨. 요청에 없고, 적지 않은 프로젝트는 어차피 지금 규칙이 필요함 |
| 임시 폴더에서 패키지를 빌드하기 (bugs-1) | keep | 시간이 더 들고 빌드 명령을 알아야 함 |

