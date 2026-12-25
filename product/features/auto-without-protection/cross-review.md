## Review (plan) 2026-12-25 11:27 auto-without-protection

Reviewers: 2 (size normal, range default, risky: 자율 작업의 병합 조건과 main push를 막는 규칙을 바꿈)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent | replaced Codex subscription: codex exit 1: ERROR: You’ve hit your usage limit. Upgrade to Pro (https://chatgpt.com/explore/pro), visit https://chatgpt.com/settings/usage to purchase more credits or try again at Dec 27th, 2026 8:1 |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| PR 필수나 필수 CI가 빠진 규칙이 표에 없음 (bugs-1, fresh-2) | 받음 | `protectionBody(false)`가 그 경우. 두 줄을 따로 판정 |
| 정해진 검사가 하나만 있으면 통과함 (bugs-1, fresh-2) | 일부 받음 | 처음에는 ✗로 받았으나 사용자가 너무 빡빡하다고 함(2026-12-25). `?`로 알리고, CI만으로 판정하지 않으면 고정 검사가 대신 확인함 |
| 필수 CI가 없는 규칙이 ✗를 피함 (bugs-1) | 해당 없음 | ✗ 조건을 없앰 |
| 기다릴 이름이 0개면 아무 검사나 통과 (fresh-2) | 받지 않음 | 고정 검사가 VERIFIED여야 병합함. 완료 기준의 단계로 확인 |
| 이름을 시작할 때 고정 (fresh-2) | 받음 | 기준이 도중에 약해지지 않음 |
| main CI도 같은 틈 (bugs-1, fresh-2) | 받음 | PR의 CI를 기다리지 않기로 해(사용자 결정 2026-12-25) main의 CI가 실패를 잡는 곳이 됨. 완료 기준 main-ci-by-name |
| 붙여 넣을 명령의 내용 (bugs-1, fresh-2) | 받음 | `github.mjs`의 규칙을 그대로 씀. fast면 사람의 push를 막지 않음 |
| 두 API의 답이 다름 (bugs-1) | 받음 | 찾으면 ✓, 못 찾고 하나라도 못 읽으면 확인하지 못함 |
| pre-push를 독립된 방어로 적음 (bugs-1, fresh-2) | 받음 | `core.hooksPath`가 상대 경로라 맞음. 남는 위험에 적음 |
| 되돌리기 어려운 결정이 있음, ADR과 문서 (fresh-2) | 받음 | ADR 0019의 문장은 그대로 맞음(모든 검사가 통과해야 함은 바뀌지 않음) |
| 시작 로그 (fresh-2) | 받음 | no-rule-report에 넣음 |
| 이미 통과하는 단계, 이름이 맞는 테스트가 없어도 0 (fresh-2) | 받음 | 항목마다 지금 실패하는 단계를 둠. 이름 접두사는 구현 때 지킴 |
| 병합하지 않은 커밋을 보고서에 (bugs-1) | 받음, 사람 확인 | 승인 요청에 적음 |
| prepare가 git push --dry-run (fresh-2) | 받지 않음 | T-093이 먼저 확인할 일로 적어 둠 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 강화를 먼저, 완화를 나중에 두 단계로 | keep | 한 작업으로 하되 강화 커밋을 먼저 둠 |
| GitHub의 답을 그대로 보이기 | change now | 모르는 답은 그대로 보임. 요금제 제한은 사용자가 구분을 요청함 |
| not-pushed-yet을 T-146으로 | keep | 같은 줄을 고침 |

## Review (code) 2026-12-25 23:38 auto-without-protection

Reviewers: 2 (size normal, range default, risky: .githooks/pre-push)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| main CI가 `not run`이면 고칠 지적 하나에 실행이 멈춤 (bugs-1, important) | accepted | 허용하는 상태를 세 곳에 따로 적어 한 곳을 빠뜨림. `MAIN_OK` 하나로 모으고 테스트를 더함 |
| 답을 받지 못한 자기 병합이 "실행기가 병합하지 않은 커밋"으로 나옴 (bugs-1, minor) | accepted | 그 PR 번호를 함께 적음 |
| 따옴표를 쓴 검사 이름을 알아보지 못함 (bugs-1, minor) | accepted | 따옴표를 떼고 견줌 |
| CI와 상관없는 거절도 CI가 끝나기를 기다림 (bugs-1, minor) | rejected | GitHub의 글로는 필수 검사와 다른 정책을 가릴 수 없음. 기다림에 한도가 있고 거절 이유는 `merge-refused` 로그에 있음. 충돌은 최신 main을 담은 커밋만 병합하므로 드물고, 사람 승인 필수는 시작 전에 ✗로 걸림 |
| 정해진 이름이 없는 CI에서 뒤늦은 실패를 놓침 (fresh-2, important) | accepted | 이름이 하나도 없으면 통과로 읽은 뒤에도 다시 읽음 |
| 규칙을 main이 아니라 기본 브랜치에서 물음 (fresh-2, important) | accepted | 병합하는 브랜치를 `MERGED_INTO` 하나로 정해 함께 씀 |
| `Verify (base checks)`를 기다리는지 보는 테스트가 없음 (fresh-2, important) | accepted | 두 검사만 성공한 경우를 더함 |
| 바꿔도 통과하는 동작 3개 (fresh-2, minor) | accepted | 재개 때 이름 고정, 늦게 통과한 검사 지우기, 다시 지켜보기의 테스트를 더함 |
| `check`의 종료 코드 검사가 디스크가 부족한 컴퓨터에서 약함 (fresh-2, minor) | rejected | 디스크 말고 다른 ✗가 없는 것은 늘 확인함. 디스크 값을 꾸미려면 보호 파일에 시험용 입구가 필요함. CI에서는 0을 확인함 |
| 낡은 주석 (fresh-2, minor) | accepted | 고침 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 시작 때 읽은 필수 CI 여부로 검토와 함께 기다리고, 거절 뒤 다시 하기는 읽지 못했을 때만 | keep | 규칙은 밤사이 바뀔 수 있고, 거절 뒤에 기다리는 길은 어차피 필요함. 길을 둘로 늘리지 않음 |
| 판정을 `rounds()` 밖의 메서드로 | keep | 회차의 값 10여 개를 함께 써서 옮기면 인자만 늘어남 |
