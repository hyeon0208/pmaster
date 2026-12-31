## Review (plan) 2026-12-31 08:02 after-compaction

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/status.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 리더의 줄에 시키는 글이 없는지 보는 기준이 없음 (bugs-1, security-2) | 받아들임 | 단계마다 보는 step과, 검토·판정·반영 단계의 말을 정함 |
| 리더의 작업을 잘못 고를 수 있음 (bugs-1) | 받아들임 | main에 이미 진행 중이거나 완료인 작업을 빼고, 하나로 정해지지 않으면 규칙만 냄 |
| 실제 압축으로 확인하지 않음 (bugs-1, security-2) | 받아들임 | 자율 작업에서는 실제 `claude`를 띄울 수 없어 `확인 못 함`으로 적음. 전문이 오지 않으면 파일을 읽으라는 말을 더함 |
| 리더의 줄에 길이 기준이 없음 (bugs-1) | 받아들임 | 같은 상한을 둠 |
| 이어받은 작업의 규칙이 빠짐 (bugs-1) | 받아들임 | 사람의 브랜치와 승인 줄을 그대로 두라는 말을 더함 |
| 오류가 날 때의 동작이 없음 (bugs-1) | 받아들임 | TASKS.md를 읽지 못해도 pmx-run과 규칙은 나옴 |
| 다시 셀 방법이 없음 (bugs-1) | 받아들임 | 대화 기록으로 세는 법을 적음 |
| pmx-run이 5,000토큰을 넘을 수 있음 (bugs-1) | 이번에는 하지 않음 | 추천대로 안내만 넣음. 범위 밖에 적음 |
| 비밀 값 규칙이 줄에 없음 (security-2) | 받아들임 | 커밋하면 작업이 바로 보류되고 되돌릴 수 없음 |
| 제목에 숨은 문자가 남음 (security-2) | 받아들임 | 줄 전체에서 지우고 제목을 따옴표로 묶음 |
| 묻지 않은 작업을 다시 시작할 수 있음 (security-2) | 받아들임 | 사람의 세션에만 조건을 붙임 |
| 이름이 맞는 테스트가 없어도 통과함 (security-2) | 받아들임 | 네 이름이 저마다 실패하는 것을 보고 progress.md에 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 리더에게는 단계 계산 없이 고정 문장만 | 그대로 감 | 맡긴 일이 단계와 다시 읽을 파일을 말하는 것이고, 알 수 없을 때는 고정 문장만 남음 |
| 첫 글과 규칙 문장이 같은 상수를 씀 | 그대로 감 | 첫 글의 규칙은 길고 까닭이 붙어 있어 줄에 그대로 넣을 수 없음. 같은 파일에 나란히 둠 |

