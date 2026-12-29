## Review (plan) 2026-12-30 04:23 wiki-task-end

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/verify/)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**bugs**

- **계획 수정:** 이어서 작성한 작업의 범위가 모호합니다. 종류 없는 두 번째 `task:` 줄이 첫 줄의 종류를 이어받더라도, `wiki:` 줄은 마지막 구간에서만 찾는지 명시하고 양쪽에 기록된 경우를 테스트하세요.
- **계획 수정:** “이 변경에서 바뀜”의 기준에 미추적 파일, 삭제·이름 변경, 커밋되지 않은 변경과 하위 프로젝트 경로의 처리 방식을 추가하세요. 삭제된 페이지는 “파일이 있음” 조건과 충돌할 수 있습니다.
- **사람의 결정 필요:** 완료된 작업에 `task:` 줄 자체가 없으면 흐름도는 알림만 내지만, 성공 기준은 기록이 없으면 실패한다고 읽힙니다. 선택지는 **알림만** 또는 실패입니다. 기존 작업을 막지 않으려는 목적에 맞춰 알림만 내도록 권합니다.
- **계획 수정:** 허용 경로와 `none`의 “틀의 글 그대로”가 무엇인지 구체적으로 나열해야 결과를 재현할 수 있습니다. 여러 경로 중 하나라도 잘못되면 실패하는지도 명시하세요.

**fresh**

- **사람의 결정 필요:** 작업별 이력과 자동 차단이 꼭 필요한지 확인할 만합니다. 대안은 PR 체크리스트에 변경 페이지 또는 사유를 한 번 기록하는 방식입니다. 작업별 추적이 핵심이라면 현재 방식을, 누락 방지만 목적이라면 더 작은 PR 체크리스트를 권합니다.

**structure**

- **계획 수정:** 기준 브랜치를 찾지 못한 경우, 작업 번호가 여러 기능 폴더에 있거나 중복된 경우의 결과를 정해야 환경에 따라 검사가 달라지지 않습니다.
- **계획 수정:** “몇 초 안”을 측정 가능한 시간과 대상 저장소 규모로 정의하세요. 자동 작업자가 알림을 확인할 수 있도록 출력 형식과 종료 코드도 명시하세요.
- **사람의 결정 필요:** `progress.md`의 문법과 허용 경로는 이후 도구와 기록이 의존할 계약입니다. 변경 시 이전 기록을 계속 읽을지, 일괄 변환할지 선택해야 합니다. **이전 문법을 계속 읽는 방식**을 권합니다.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance 기준만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 끝난 것으로 옮기기 전에 돌리면 헛통과 (security-2) | 고침 | 명령이 본 작업을 말하고, 도중인 작업은 이름을 대며 알림 |
| 같은 변경에서 문서 검사 표시를 지우면 꺼짐 (security-2) | 고침 | 기준 커밋의 표시도 봄 |
| 다른 작업이 사이에 있으면 종류가 사라짐 (security-2) | 고침 | 그 작업의 모든 `task:` 줄을 봄 |
| `own-docs`가 작업 전에도 통과함 (security-2) | 고침 | 켠 것과 켜지 않은 것을 짝으로 견줌 |
| 새 번호가 바로 끝난 경우, 폴더나 `progress.md`가 없는 경우 (security-2) | 고침 | 완료 기준에 더함 |
| 이유에 적으면 안 되는 것 (security-2) | 고침 | 지침에 한 줄, 되풀이하는 글은 자름 |
| 종류가 없을 때 실패로 할지 (security-2) | 알림 그대로 | 승인된 결정. 요약에 한계로 적음 |
| `docs/topics/`를 받을지 (security-2) | 받음 | 승인된 자리에 하나 더한 것이라고 적음 |
| 이어서 한 작업에서 읽는 범위 (bugs-1) | 고침 | 그 작업의 모든 구간 |
| 새 파일, 지운 파일, 커밋하지 않은 변경, 여러 경로 가운데 하나가 틀림, 틀의 글 (bugs-1) | 고침 | 결정 절에 적음 |
| `task:` 줄이 없을 때 (bugs-1) | 알림만 | 먼저 시작한 작업을 막지 않음 |
| 기준 브랜치가 없을 때, 끝나는 코드 (bugs-1) | 고침 | verify는 이미 INCONCLUSIVE, 명령은 2 |
| 번호가 겹치거나 기능 폴더가 여럿 (bugs-1) | 그대로 둠 | 겹친 번호는 이미 verify가 실패시키고, 폴더는 작업 줄의 `feature:` 하나만 봄 |
| 옛 기록 문법 (bugs-1) | 그대로 읽음 | 종류 없는 줄도 계속 유효함 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| PR 체크리스트에 한 번만 적기 (bugs-1) | keep | 작업마다 기록이 남는 것이 승인된 기획이고, PR을 쓰지 않는 프로젝트도 있음 |

