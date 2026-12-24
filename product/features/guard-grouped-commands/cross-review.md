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

## Review (code) 2026-12-23 23:58 guard-grouped-commands

Reviewers: 3 (size normal, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, security | chief architect | Claude sub-agent |  |
| goal-3 | goal, tests | senior product manager (PM) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| `( … )` 안 `case` 무늬의 `)`가 묶음을 닫아 `cd`가 일찍 풀림 (bugs-1, fresh-2, goal-3) | accepted | 판정 함수로 재현함. `case`~`esac`를 따라가 무늬의 `)`를 따로 읽음. 시험 추가 |
| 배열의 값, `[[ … ]]`, `case`의 무늬, 함수 이름을 명령으로 봐 새로 막음 (bugs-1, fresh-2, goal-3) | accepted | 완료 기준 1과 어긋남. 값으로 읽게 고치고 `autoMerge`를 켠 설정까지 시험에 넣음 |
| `if command -v vercel` 같은 확인이 새로 막힘 (bugs-1, fresh-2) | accepted | 둘째 읽기에서 `command -v`와 `-V`는 찾기만 하는 것으로 봄. 묶지 않은 꼴은 전부터 막던 것이라 그대로 둠 |
| `$( )`, `<( )`가 따옴표 안의 `)`에서 끝남 (fresh-2) | accepted | 둘째 읽기에서 따옴표를 건너뛰고 짝을 찾음. 짝이 없으면 전처럼 셈 |
| 따옴표 표시가 다음 낱말로 샘 (fresh-2) | accepted | 낱말이 시작될 때마다 새로 정해지게 바꿈 |
| 붙여 쓴 `}` 앞이 따옴표면 놓침 (bugs-1) | accepted | 낱말 전체가 아니라 `{`와 `}` 글자가 따옴표 안인지로 봄 |
| `env -S` 글 맨 앞의 옵션, `env -u HOME -S` (bugs-1) | accepted | 글을 `env`의 인자로 다시 읽음. `env`가 지운 답 변수도 이어짐 |
| `exec -a`, `time -o`, `env -a`, `npx -p`의 값 (bugs-1, fresh-2) | accepted | 같은 옵션 표에 줄만 더함. `npx -c`와 `sudo -D`는 ADR과 T-118에 한계로 적음 |
| git 실행과 `mv` 판정이 두 배로 느려짐 (bugs-1, fresh-2) | accepted | 두 읽기에서 같은 명령은 한 번만 판정함. 실제 명령에서 전과 같은 시간 |
| 시간 시험이 "한 번만 판정"을 지키지 못함 (goal-3) | accepted | 갈래를 넷으로 늘림. 그 코드를 지우면 3.4초가 걸려 실패하는 것을 봄 |
| 지워도 통과하는 코드: 따옴표 표시, `coproc`, `nocorrect` (goal-3) | accepted | 시험 추가 |
| 지워도 통과하는 코드: 주석 뒤 다시 읽을 때의 `groups` (goal-3) | rejected | 주석을 모두 지운 읽기가 같은 명령을 다시 보므로 결과가 같음. 빼면 한 읽기 안에 두 방식이 섞여 그대로 둠 |
| `for k in …; do unset $k; done`이 막히는 것을 사람에게 알릴 것 (goal-3) | accepted | 승인된 성공 기준과 같은 결과라 그대로 두고 PR과 보고서에 따로 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| `( )`, `{ }`, `$( )`, `case`를 한 함수가 재귀로 읽는 작은 해석기로 바꿈 | keep | 지적된 틈은 지금 구조에서 고쳤고, 바꾸려면 첫째 읽기를 없애는 것까지 다시 재야 함. 첫째 읽기를 없앨 조건을 ADR 0025에 적음 |
| 도구 지식(`WRAPPERS`, `VALUED`, `LAUNCHERS`)을 표 하나로 모음 | next task | 이미 등록하기로 한 T-118의 글에 넣음. 새 작업은 만들지 않음 |
| 첫째 읽기를 없앨 조건을 적음 | change now | ADR 0025의 결과에 적음 |

### Second reading of the fixes (2026-12-24)

The same three reviewers read the fixes: bugs-1 CLEAR, fresh-2 and goal-3 OPEN.

| Point (seat) | Decision | Reason |
|---|---|---|
| `([[ … ]])`에서 `]]`와 `)`가 붙으면 시험이 끝나지 않은 것으로 봐 뒤의 묶음을 놓침 (bugs-1, fresh-2, goal-3) | accepted | 판정 함수로 재현함. `]]` 바로 뒤의 `)`에서 시험을 끝냄. 시험 추가 |
| `$( … )` 안의 heredoc이나 주석에 짝 없는 따옴표가 있으면 뒤를 놓침 (fresh-2) | accepted | 그런 글이 있으면 전처럼 괄호만 셈. 시험 추가 |
| 배열 안의 괄호가 밖의 `( … )`를 닫아 `cd`가 일찍 풀림 (fresh-2) | accepted | 배열 안의 괄호는 배열로 셈. 시험 추가 |
| zsh의 붙여 쓴 `{if …}`, `{! …}` (fresh-2) | accepted | `{`를 먼저 떼고 셸의 낱말을 봄. 시험 추가 |
| 주석 안의 `case`, `[[`가 값을 열어 뒤의 명령을 놓침 (fresh-2) | accepted | 값이 끝나지 않으면 값으로 보던 것도 명령으로 다시 읽음. 시험 추가 |
| `esac` 처리를 지켜보는 시험이 없음 (goal-3) | accepted | 시험 추가 |
| `$( … )` 안 `case`의 한계가 따옴표 밖에서도 같음, "둘째 읽기에서는"이 빠짐 (goal-3) | accepted | ADR 0025의 문구를 고침 |

### Third reading (2026-12-24)

bugs-1, fresh-2 and goal-3 read 9ac8254: all CLEAR, nothing critical. The points they left:

| Point (seat) | Decision | Reason |
|---|---|---|
| `<<<`나 주석이 아닌 `#`만 있어도 `$( … )`의 따옴표를 보지 않아 뒤를 놓침 (bugs-1, fresh-2, goal-3) | accepted | heredoc의 `<<`와 낱말 첫머리의 `#`만 봄. 시험 추가 |
| 주석이 연 `case`를 뒤의 `)`가 `body`로 바꿔 다시 읽지 않음 (bugs-1, fresh-2, goal-3) | accepted | 끝나지 않은 `body`도 다시 읽음. 시험 추가. 주석의 `[[`나 `case`를 진짜 `]]`나 `case … esac`가 닫는 꼴은 드물어 ADR 0025에 한계로 적음 |
| `]])`를 나누는 줄과 heredoc 확인을 빼도 시험이 통과함 (goal-3) | accepted | 시험 추가. 두 줄을 각각 뺀 사본에서 실패하는 것을 봄 |
| ADR의 `case` 한계가 묶음만 말함. 묶지 않은 명령도 놓침 (bugs-1) | accepted | "뒤의 명령"으로 고침 |
| 다시 읽기가 intent에 없음 (goal-3) | accepted | "구현에서 달라진 점"에 적음 |
| 전부터 있던 틈: `2>&1`이나 `${`가 있는 글에서 주석의 짝 없는 따옴표가 뒤를 삼킴 (bugs-1, fresh-2) | next task 후보 | 첫째 읽기를 바꾸는 일이라 이번 범위 밖. ADR 0025에 적고 보고서에서 사람에게 물음 |
| 전부터 있던 틈: 커밋 메시지 heredoc의 닫히지 않은 `(` 뒤를 놓침 (bugs-1) | next task 후보 | 위와 같음 |

The same reviewers read d418672 (the two lines and their tests): all CLEAR. fresh-2 and goal-3 asked for two words in the decision record's limits (`case … esac`, `2>&1`): done. bugs-1 found a comment right after a `)` inside `$( … )`: fixed with a test. A `case` that ends in `fi esac` without a `;` may be blocked for the name of a pattern (bugs-1): left, very rare.
