## Review (plan) 2026-12-28 21:23 local-tasks

Reviewers: 3 (size large, range 2-3 from progress.md, risky: .claude/agents/judge.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal | senior developer (backend or frontend, by the files changed) | Claude sub-agent | replaced Codex subscription: codex exit 1: Error: thread/start: thread/start failed: error creating thread: failed to l … it status: 71: sandbox-exec: execvp() of '~/.local/bin/codex' failed: Operation not permitted (code -32603) |
| security-2 | security, structure | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |
| fresh-3 | fresh, tests | chief architect | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 완료가 되지 못하는 작업: 커밋 전, 리베이스 (bugs-1) | 받아들임 | `head`를 다시 적는 때와 사람용 `done`을 정함. `merge-states` 3, 5단계 |
| 다른 브랜치의 작업을 못 바꾼다는 말이 다른 절과 어긋남 (bugs-1) | 받아들임 | 누가 바꿀 수 있는지 표로 적음 |
| 기준 브랜치에서 시작하거나 브랜치 이름을 바꾸면 검사가 꺼짐 (bugs-1) | 받아들임 | 기준 브랜치에서는 시작 거절(pmx-run 1과 같음), 이름이 바뀌면 폴더로 이음 |
| `ready`에 조건이 없음 (bugs-1) | 받아들임 | 통과 기록 또는 `re-review: CLEAR`를 요구 |
| `note --feature`로 다른 작업의 승인을 적음 (bugs-1) | 받아들임 | 다른 브랜치에서 진행 중인 작업의 기능은 거절 |
| 기록 폴더가 없을 때의 verify 결과가 불분명 (bugs-1) | 받아들임 | 5절에 경우마다 결과를 표로 적음 |
| `connect`가 다른 클론의 기록을 가져감 (bugs-1) | 받아들임 | 원래 폴더가 있으면 거절 |
| CI의 하위 프로젝트 표시 (bugs-1) | 받아들임 | 두 표시를 합쳐 폴더마다 한 번 |
| 설정 키 확인, 사람용 완료 명령 (bugs-1) | 질문으로 | 질문 6, 그리고 1과 5 |
| `depends`, `feature`를 지워 사람이 정할 작업에서 풀림 (security-2) | 바꿔 받아들임 | 빼기를 모두 사람만 하게 하면 평범한 정리도 막힘. 고친 뒤 `personDecides`에서 풀릴 때만 거절 |
| 위치 변수 막기가 부족함 (security-2) | 받아들임 | 코드에서 확인(`checkAnswer`는 검토와 `prepare`만 봄) |
| 10초 넘은 잠금이 지워짐 (security-2) | 받아들임 | 코드에서 확인. 커밋 5초 제한, 자기 잠금만 풂 |
| 기준 브랜치가 아닌 곳에 합쳐진 PR (security-2) | 받아들임 | `merge-states` 4단계 |
| 줄바꿈과 표시로 승인 줄을 꾸밈 (security-2) | 받아들임 | 거절 |
| 공개 PR에 홈 경로 (security-2) | 받아들임 | 저장소가 공개인 것을 확인. `folder`도 `~`로 적음 |
| 기록 폴더 권한, 비밀 값 (security-2) | 받아들임 | 700/600, 적기 전에 검사 |
| 사람만 쓰는 명령의 세기, 형식 버전 (security-2) | 질문으로 | 질문 1, 7. 추천은 검토자와 같음 |
| 이름이 맞는 테스트가 없어도 통과 (fresh-3) | 다음 작업(T-237) | 직접 확인함. 기능 123개에 이미 있는 문제라 verify에서 한 번에 고침. 이 작업의 기준은 처음에 실패하는 것으로 이름이 맞음을 확인 |
| 단계마다 실패를 확인 (fresh-3) | 받아들임 | 일하는 순서 1 |
| 이미 통과하는 단계 (fresh-3) | 받아들임 | 새 동작과 한 단계로 묶음 |
| 글 검사의 범위 (fresh-3) | 받아들임 | 볼 파일과 허용 목록을 적음 |
| squash, rebase, 되돌린 머지, `connect`, 강제 종료 (fresh-3) | 받아들임 | `merge-states`, `list-missing`, `write-together`에 더함 |
| "여럿"이 모호함 (fresh-3) | 받아들임 | 프로세스 8개, 20번씩 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 작업마다 파일 하나를 git에 둠 | 지금대로 | 사용자가 저장소 밖을 승인함. 이 안과 버린 까닭을 ⚠ 절에 적어 다시 보게 함 |
| T-240을 PR 둘로 더 나눔 | 지금대로 | 사용자가 PR 둘(T-240, T-236)로 정함. 단계마다 커밋을 나누고, pmaster의 설정은 T-236 전에 켜지 않으므로 중간 상태가 쓰이지 않음 |
| 저장소 방식을 끝낼 조건을 적음 | 지금 바꿈 | 사용자 답: 설정 키 없이 T-236에서 옛 방식을 없앰 |

## Review (code) 2026-12-29 09:19 local-tasks

Reviewers: 3 (size large, range 2-3 from progress.md, risky: .claude/agents/judge.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, screen | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| security-2 | security, structure | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |
| fresh-3 | fresh, tests | chief architect | Claude sub-agent | replaced Codex subscription: codex exit 1: Error: failed to initialize in-process app-server client: Failed to synchronize managed preferences |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|

