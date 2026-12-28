## Review (plan) 2026-12-29 06:27 tasks-done

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/status.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그 관점**

- **계획에서 수정:** 완료 명령이 두 파일을 순차적으로 수정하다가 중단되면 작업이 사라지거나 중복될 수 있습니다. 실패 시 원본을 보존하고 재실행할 수 있는 처리 방식과 이를 검증하는 기준을 추가하세요.
- **계획에서 수정:** “다른 줄은 그대로”와 새 파일 생성·`## Completed` 삽입이 충돌할 수 있습니다. 기존 파일에 해당 제목이 없거나 여러 개일 때의 동작과 변경 가능한 줄을 명시하세요.
- **계획에서 수정:** 같은 번호가 두 파일에 있을 때 중복 검사, 완료 판정, 완료 명령의 우선순위가 불명확합니다. 특히 이미 옮긴 번호와 두 줄에 있는 번호를 구분하는 기준을 정하세요.
- **계획에서 수정:** “기록이 한 줄도 빠지지 않음”을 검증할 이전 기준과 비교 방법이 없습니다. 이동 전후 작업 줄과 들여쓴 설명을 비교하고, 순서 변경 허용 여부도 명시하세요.

**새 출발 관점**

- **사람의 결정 필요:** 모든 읽기 경로를 바꾸고 완료 명령을 도입하는 대신, 기존 파일을 유지하면서 완료 항목을 접거나 읽기 시 활성 작업만 추출하는 방법도 있습니다. **추천:** 목표가 사람과 AI의 읽기 부담 감소라면 먼저 활성 작업만 추출하는 방식을 선택하세요. 별도 보관 파일이 제품 요구라면 현재 방향이 적합합니다.

**구조 관점**

- **계획에서 수정:** 완료 파일을 매 작업마다 전체 읽는다면 AI의 입력량만 줄고 스크립트의 비용은 남습니다. 예상 파일 크기에서 허용할 실행 시간과 확인 방법을 정하세요.
- **사람의 결정 필요:** 병렬 완료가 같은 파일을 수정할 때 충돌을 허용할지, 직렬화할지 선택해야 합니다. **추천:** 범위 밖인 T-132와 경계를 명시하고, 충돌 시 자동 덮어쓰기 없이 실패하도록 결정하세요.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance만 검토했습니다.

#### security-2: Claude sub-agent

1. `[decision]` 관문이 기준에 없음: 폴더의 TASKS-DONE.md에 있어도 main에서 남아 있으면 계속 빼야 함
2. 되돌리는 길이 없음(`--undo`)
3. `pmx-ask`와 `pmx-wiki`의 다음 번호가 두 파일을 봐야 함
4. `told-where`의 비교 기준이 없음: 글자 비교는 한 번 하고, 테스트는 번호 목록으로
5. `land`의 커밋 메시지, 읽은 문서 확인, 테스트 먼저 단계가 기준에 없음
6. 쓰는 중 멈추면 줄을 잃을 수 있음
7. 두 파일을 이어 붙여 읽으면 닫히지 않은 코드 블록이 끝난 작업을 숨김
8. 이미 도는 실행기는 옛 코드로 `TASKS.md`만 읽음

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 끊기면 잃거나 겹침 (bugs-1, security-2) | 받음 | 새 파일을 먼저 쓰고, 다시 부르면 같은 줄만 지움 |
| `## Completed`가 없거나 여럿일 때 (bugs-1) | 받음 | 없으면 더하고, 여럿이면 첫째 |
| 같은 번호의 우선순위 (bugs-1) | 받음 | 남은 작업이 이김 |
| 기록이 빠지지 않음을 견주는 법 (bugs-1, security-2) | 받음 | 옮길 때 글자 그대로 한 번 견주고, 테스트는 번호 목록 |
| 스크립트가 끝난 것까지 읽는 비용 (bugs-1) | 받지 않음 | 지금도 같은 양을 읽음. 늘지 않음 |
| 함께 끝날 때의 충돌 (bugs-1) | 받음 | git의 충돌로 두고 T-132에 맡김 |
| `[decision]` 관문, 되돌리기, `pmx-ask`, 빠진 기준, 따로 읽기, 도는 실행기 (security-2) | 받음 | 기획과 완료 기준에 넣음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 파일은 그대로 두고 읽을 때만 남은 작업을 뽑음 | keep | 사람이 다른 파일로 옮기라고 정함 |

