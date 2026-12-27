## Review (code) 2026-12-27 23:18 session-leftovers

Reviewers: 2 (size normal, range default, risky: scripts/lib/auto/claude.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent | replaced Codex subscription: codex exit 1: Error: thread/start: thread/start failed: error creating thread: failed to l … it status: 71: sandbox-exec: execvp() of '~/.local/bin/codex' failed: Operation not permitted (code -32603) |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 오래 돈 명령이 마지막에 남긴 것을 놓침 (bugs-1-1, fresh-2-1) | accepted | 두 검토자가 재현. 묶음이 정말 비었을 때만 지우고 테스트를 더함 |
| 실패와 끝낸 개수가 기록에 없음 (bugs-1-2, fresh-2-4) | accepted | 결과의 `leftovers`를 리더 로그와 검토 기록에 남김. "명령이 0개"는 짧은 명령뿐인 세션에서도 나와 남기지 않음 |
| AI가 띄운 공용 데몬도 끝냄 (bugs-1-3, fresh-2-3) | accepted | Gradle·Kotlin 데몬과 그 자식은 둠. 다른 공용 서버는 intent의 받아들이는 것에 적음 |
| end()의 주석이 동작과 다름 (bugs-1-4) | accepted | 주석을 고침 |
| 동기 git이 1초 관찰을 막음 (fresh-2-2) | accepted, 문서만 | 별도 프로세스는 이 버그에 비해 큼. 놓칠 수 있는 것에 적음 |
| 번호 재사용과 MCP 서버의 테스트가 없음 (fresh-2-5) | accepted | `commandNotes`에 목록을 넣는 테스트 2개를 더함 |
| ps 해석이 `groupOf`와 겹침 (fresh-2-6) | rejected | 읽는 칸과 실패할 때의 답이 다르고, verify의 코드를 함께 바꾸게 됨 |
| 다시 보기: 데몬의 이름만 적힌 명령(`pkill -f GradleDaemon` 등)도 데몬으로 봄 (bugs-1, fresh-2) | accepted | `java`로 도는 것만 데몬으로 보고 테스트를 더함 |
| 다시 보기: 거절된 검토의 기록에 `leftovers`가 없음 (bugs-1, fresh-2) | accepted | 거절된 기록에도 남김 |
| 다시 보기: `java`의 경로에 공백이 있으면 데몬을 알아보지 못함 (bugs-1, fresh-2) | accepted | 데몬의 클래스 이름으로 알아보고, AI의 명령을 돌리는 셸은 뺌. 테스트에 그 경로를 더함 |
| 다시 보기: 끊을 때 `gradlew`가 돌고 있으면 데몬도 끝남 (fresh-2) | accepted, 문서만 | 전부터 있던 동작이라 위키에 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| `CLAUDE_CODE_SHELL_PREFIX`로 명령이 시작될 때 묶음을 기록 | keep | 공식 문서(2026-12-27)에서 hook과 MCP 서버의 시작 명령도 감싼다. 감싸는 스크립트가 틀리면 MCP 서버와 모든 명령이 깨지고 사람이 정한 값과 부딪힌다. 지금 방법은 틀려도 전처럼 남을 뿐이다 |

