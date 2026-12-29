## Review (plan) 2026-12-30 00:34 tasks-md-conflict

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/auto/main.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### bugs

- **계획에서 수정:** `task-lines`는 작업 줄의 이동을 허용하면서 “줄의 순서가 바뀌면” 거절합니다. 변경 대상 작업 줄의 이동은 허용하고, **변경하지 않은 줄 사이의 순서 변경**은 거절한다고 구분해야 합니다.
- **계획에서 수정:** 검증은 작업의 구역·체크·내용만 비교하므로, 같은 구역에서 잘못된 위치에 놓여도 통과할 수 있습니다. 정해진 앞줄 기준 위치도 독립적으로 검증해야 합니다.
- **사람의 결정 필요:** 같은 구역에서 기준이 될 앞줄이 main에 하나도 없을 때 위치가 정의되지 않았습니다. 선택지는 구역 맨 앞에 놓기 또는 리더에게 넘기기입니다. **리더에게 넘기기**를 권합니다.
- **계획에서 수정:** 성공 기준은 두 파일에서만 겹치면 항상 해결한다고 읽히지만, 실제 규칙은 같은 번호 수정 등에서 리더에게 넘깁니다. 자동 해결 조건을 만족할 때만 머지한다고 명시해야 합니다.
- **계획에서 수정:** 변경 기록에 동일한 줄이 양쪽에 있을 때 단순히 순서대로 존재하는지만 확인하면 한쪽 추가분의 누락을 놓칠 수 있습니다. 공통 기준점 대비 양쪽 추가분의 **개수와 순서**를 검증해야 합니다.

### fresh

- **사람의 결정 필요:** 충돌 해결기를 만들지, 작업별 변경 기록 파일로 나눠 충돌 자체를 없앨지 선택할 수 있습니다. 연결 프로젝트 변경이 크다는 전제라면 **이번에는 좁은 자동 해결 규칙**을 권합니다.

### structure

- **계획에서 수정:** 실패 시 작업 폴더 복구 기준에 추적 파일뿐 아니라 미추적 파일과 기존 스테이징 상태의 보존 여부를 명시하고 검증해야 합니다. 작업 중인 변경을 잃으면 되돌리기 어렵습니다.
- **계획에서 수정:** 별도 검증 실패와 규칙 불일치를 구분할 수 있도록 로그에 실패 단계와 사유를 남기고, 정상적인 리더 이관과 오류의 로그 수준을 정해야 합니다.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance 기준만 검토했습니다.

#### security-2: Claude sub-agent (요약)

기획에서 고칠 것 7개: 빈 줄이 규칙에 없음(브랜치 커밋 456개 가운데 210개가 빈 줄도 바꿈), 앞줄이 없을 때의 자리, 푼 커밋에 다른 파일이 섞이지 않기, 편집기가 열리지 않기, 하위 줄이 다른 작업에 붙지 않기, 바꾸지 않은 번호 줄의 순서, 이어받은 브랜치도 같은지 적기. 사람이 정할 것은 없음. 막을 보안 문제는 없음.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 옮긴 줄과 바꾸지 않은 줄의 순서를 구별 안 함 (bugs-1) | 고침 | intent와 `task-lines`에 구별해 적음 |
| 구역 안의 자리를 확인하지 않음 (bugs-1) | 일부 고침 | 들여 쓴 줄이 다른 작업에 붙는 것은 확인이 거절함. 같은 구역의 위아래만 다른 것은 뜻이 같아 보지 않음 |
| 앞줄이 없을 때의 자리 (bugs-1, security-2) | 고침 | 구역의 설명 글 뒤. 제목은 늘 앞줄이고, 구역이 없으면 리더에게 |
| 두 파일에서만 겹치면 늘 푸는 것으로 읽힘 (bugs-1) | 고침 | "규칙에 맞으면"을 더함 |
| 양쪽에 같은 줄이 있으면 빠진 것을 놓침 (bugs-1) | 고침 | 개수도 견줌 |
| 되돌릴 때 커밋하지 않은 파일 (bugs-1) | 고침 | `else-leader`에 있음. git은 스테이징하거나 고친 파일이 있으면 리베이스를 시작하지 않으므로 그때는 아무것도 건드리지 않음 |
| 까닭의 구별 (bugs-1) | 고침 | 로그의 `why`에 규칙과 확인을 구별. 실행기의 로그에는 수준이 없음 |
| 빈 줄 (security-2) | 고침 | 빈 줄은 세지 않는다고 적고 기준에 넣음 |
| 다른 파일이 커밋에 섞임 (security-2) | 고침 | 두 파일만 더함. 기준에 넣음 |
| 편집기 (security-2) | 고침 | 실행기의 git은 편집기를 열지 않음. 기준에 넣음 |
| 하위 줄 사이에 낌 (security-2) | 고침 | 하위 줄 뒤에 놓고 확인도 봄 |
| 바꾸지 않은 번호 줄의 순서 (security-2) | 고침 | intent에 적음 |
| 이어받은 브랜치(`carry`) (security-2) | 고침 | 같은 함수라 같은 규칙이라고 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 작업마다 기록 파일을 나눠 겹침을 없앰 (bugs-1) | keep | 연결된 프로젝트까지 바뀜. 검토자도 이번에는 좁은 규칙을 권함 |

