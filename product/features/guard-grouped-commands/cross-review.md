## Review (plan) 2026-12-23 22:55 guard-grouped-commands

Reviewers: 2 (size small, range 1-5 from config)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| `env -S`의 글과 뒤의 인자에 나눠 쓴 명령이 빠짐 (bugs-1, fresh-2) | 받음 | 글자로 넣어 보니 지금 통과함. 이어서 판정한다고 적고 기준에 넣음 |
| "그냥 쓰면 통과하는 명령은 묶어도 통과"가 거짓: `(cd /tmp/x && rm -rf build)`는 지금도 막힘 (bugs-1) | 받음 | 성공 기준을 "지금 통과하는 묶음은 계속 통과"로 바꾸고 그대로인 것을 적음. 지금 막는 것은 풀지 않음 |
| `envBashBlock`이 낱말을 건너뛰면 따옴표 안의 글을 새로 막음 (bugs-1) | 받음 | `parse`가 푼 명령에 규칙을 쓰는 것으로 바꿈. 커밋 메시지 예가 통과하는 것을 시험용 사본으로 봄 |
| 건너뛸 낱말 목록이 두 벌이 됨, 함수 안이 빠짐 (fresh-2) | 받음 | 위와 같은 방법으로 목록이 하나가 됨 |
| 기준 2에 Codex 답 보호, `pmx-auto run`, 원격 추적 ref, `git apply`가 없음 (bugs-1, fresh-2) | 받음 | 묶으면 지금 통과하는 것을 봄. 기준에 넣음 |
| 괄호 안의 `export`가 밖까지 가는지 정하지 않음 (bugs-1) | 받음 | 간다고 봄(더 막는 쪽) |
| `env -C`는 폴더를 바꿈 (bugs-1, fresh-2) | 받음 | `cd`처럼 다루고 기준에 넣음 |
| 주석과 묶음이 겹친 꼴 (bugs-1) | 받음 | 푼 방식도 주석을 모두 뺀 글까지 읽는다고 적고 기준에 넣음 |
| 붙여 쓴 `{git …}`와 `then`·`do`만 있는 명령이 고침에 분명하지 않음 (bugs-1) | 받음 | 고침 1과 2에 적음 |
| 평균 시간만 있고 최악 시간이 없음, hook은 10초를 넘기면 막지 않음 (fresh-2) | 받음 | 공식 hooks 문서에서 확인. 같은 안쪽 명령은 한 번만 판정하게 하고, 네 겹 명령이 6ms인 것을 잼. 기준에 1초를 넣음 |
| "풀릴 수 없음"은 과함 (fresh-2) | 받음 | 문구를 좁히고 실제 명령 3,118개에서 풀린 것 0개를 근거로 적음 |
| `sudo -u`와 `nice -n`은 같은 반복문의 같은 구멍 (bugs-1) | 받음 | 함께 고침. AI가 정한 것에 적음 |
| `timeout`·`xargs` 등은 따로 작업 (bugs-1) | 사람에게 물음 | 추천: 따로 작업 |
| 묶음 안의 `rm -rf "$변수"` (bugs-1, fresh-2) | 사람에게 물음 | 추천: 막히는 것을 받아들임 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| Claude Code의 `permissions.deny`로 두 번째 막 만들기 | 다음 작업 후보 | 공식 permissions 문서에서 `( )`, `for` 안과 `timeout` 뒤도 보는 것을 확인. 정해진 글꼴만 견줘 이 일을 대신하지 못함. `TASKS.md`에는 사람이 정한 뒤 올림 |
| hook이 시간을 넘기거나 실패하면 막기(`onFailure`) | 다음 작업 후보 | `.claude/settings.json`을 바꾸는 일이라 이번 범위 밖. 사람이 정한 뒤 올림 |

