## Review (plan) 2026-12-31 01:53 docker-stop-guard

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/guard.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent | replaced Codex subscription: codex exit 1: Error: thread/start: thread/start failed: error creating thread: failed to l … it status: 71: sandbox-exec: execvp() of '~/.local/bin/codex' failed: Operation not permitted (code -32603) |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| pmaster의 스크립트가 남의 것을 끌 수 있음: 다른 폴더의 dev-up, compose-deploy (bugs-1, security-2) | 받음 | 글에 그대로 보이므로 막음. 완료 기준 `docker-dev-up` |
| `scripts/dev-up --down`이 기록 없이 8080을 듣는 프로세스를 끔 (security-2, 의견 tech) | 받음 | 막는 글이 권하는 명령이라 이번에 고침 |
| `docker rename` (둘) | 받음 | 적힌 이름이 모두 자기 이름일 때만 통과 |
| 이름의 경계, 대문자 폴더, 해시 없는 이름 (둘) | 받음 | 이름 뒤가 끝이나 `-`, `_`, `:`일 때만. 두 꼴을 모두 봄. 해시가 없으면 남의 것 |
| 옵션의 값을 이름으로 오해, compose 하위 명령 뒤의 `-p` (둘) | 받음 | 완료 기준에 넣음 |
| 표에 없는 명령: swarm, plugin, buildx (둘) | 받음 | 공식 문서의 목록으로 표를 채움. `docker update`는 멈추거나 지우지 않아 뺌 |
| podman, colima, orb (둘) | 받지 않음, 문서에 적음 | 작업은 도커. 이 저장소와 이 컴퓨터가 쓰지 않음 |
| 이름 없이 띄운 자기 컨테이너를 못 치움 (둘) | 받음 | 막는 글이 띄울 때 쓸 이름을 알려 줌 |
| 안전하다고 아는 명령만 통과 (bugs-1) | 받지 않음 | 의견 셋 일치: 평소 명령과 플러그인이 막힘. 하위 명령을 읽을 수 없을 때만 막음 |
| 남의 볼륨을 붙인 run을 막음 (security-2) | 받지 않음, 문서와 요약에 적음 | 의견 셋 일치: 작업의 범위는 멈추기와 지우기이고 exec와 고정 볼륨이 남아 반쪽임 |
| 검토자 세션, pause·scale·create·watch의 기준 (security-2) | 받음 | 완료 기준에 넣음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 실행기가 세션의 PATH 앞에 검사용 docker를 둠 (bugs-1) | keep | 의견 셋 일치. 절대 경로와 API를 놓치고 실행기가 바뀜. 결정 기록에 버린 방법으로 적음 |
| 자율 작업 전용 도커 데몬 (bugs-1) | keep | 세션의 격리는 T-166이 정함 |

