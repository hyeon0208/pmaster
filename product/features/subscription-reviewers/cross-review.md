## Review (plan) 2026-12-23 11:29 subscription-reviewers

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

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 읽기 제한이 걸리지 않아도 기준이 통과함: `-s`와 함께 쓸 수 없고 모르는 설정은 조용히 무시됨 (bugs-1, fresh-2, goal-3) | 받음 | 인자에서 `-s`를 빼고 `--strict-config`를 넣음. 실제 확인을 구현 첫 단계로 둠. 0.163.0에서 같은지는 아직 모름 |
| 환경 변수로 가짜 답을 읽힐 수 있음 (bugs-1, fresh-2) | 받음 | guard에 넣어 보니 지금 통과함. `not-without-person`에 넣음 |
| AI가 `codex exec`를 직접 칠 수 있음 (fresh-2) | 받음 | 이 기능과 상관없이 지금도 됨. 성공 기준 2를 리뷰의 길로 좁히고 한계로 적음 |
| 답을 저장할 수 없는 창에서 매번 물음 (셋 모두) | 받음 | 그런 창에서는 질문 대신 이유를 냄. `asked-once` |
| 저장하지 못한 것을 사람이 모름 (bugs-1, goal-3) | 받음 | 창에 바로 알림. `not-without-person` |
| 보호 파일 목록에 `protected-paths.mjs`가 빠짐 (bugs-1) | 받음 | hook이 부르는 새 파일은 ⚠ 목록에 있어야 함 |
| 제한 시간이 두 곳에서 다르고 Bash 기본 제한과 겹침 (bugs-1, fresh-2) | 받음 | 위험 절에 적고 `pmx-review`에 시간을 적기로 함 |
| 시간 초과 뒤 Codex 본체가 남을 수 있음 (bugs-1, fresh-2) | 받음 | 깔린 실행 파일이 INT, TERM, HUP만 넘기는 것을 코드로 확인. 묶음째 끝냄. `claude-instead` |
| 자율 작업에는 빠진 이유가 남지 않음 (셋 모두) | 받음 | `auto/review.mjs`가 이유를 버림. 새 기준 `auto-codex-seat` |
| 로그인 확인 글은 stderr로 나오고 가려진 키가 있을 수 있음 (bugs-1, fresh-2) | 받음 | 옮기지 않음. 가짜도 stderr를 씀 |
| 키체인 로그인은 풀린 것처럼 보일 수 있음 (bugs-1) | 받음 | 한계로 적음. Claude가 맡음 |
| 질문 글에 새 파일과 요청한 글이 빠짐 (bugs-1, fresh-2) | 받음 | 질문 글에 더함 |
| 자율 작업의 diff에 비밀 파일 거르기가 없음 (fresh-2) | 받음 | `auto/main.mjs` 971행에서 확인. `auto-codex-seat` |
| 선택지 설명도 견줘야 함 (fresh-2) | 받음 | `not-without-person` |
| `crossReview`를 그대로 둔다면서 바꾸는 것이 있음 (bugs-1, goal-3) | 받음 | 예외 셋을 범위 밖 절에 적고, 하나뿐인 자리 규칙은 구독 Codex에만 적용 |
| hook 단계가 모두 "저장 안 됨"이라 아무것도 저장하지 못해도 통과함 (goal-3) | 받음 | 바른 입력은 저장되는 대조를 더함 |
| "5번 제외"와 5①의 뜻이 헷갈림 (goal-3) | 받음 | progress.md에 뜻을 적음 |
| `asked-once`와 `one-seat`의 문구가 어긋나고 단계가 빠짐 (goal-3) | 받음 | 켜진 Codex만이라고 적고 세 언어, 안내, `pmx-run` 단계를 더함 |
| 바꾸는 법과 `/pmx-auto`만 쓰는 사람 (goal-3) | 받음 | 저장 알림에 바꾸는 법을 넣고 나머지는 한계로 적음 |
| 값이 없는 옛 승인 (bugs-1) | 받음 | 쓰지 않는 것으로 봄. `auto-as-approved` |
| "쓰지 않기"인데 `crossReview`에 Codex가 켜져 있음 (bugs-1, goal-3) | 사람에게 물음 | 승인 질문 4. 추천은 사람의 답이 이김 |
| 보내는 내용이 바뀌면 다시 물을지 (bugs-1) | 사람에게 물음 | 승인 질문 7. "한 번 묻고"라는 요청에 닿음 |
| `codex sandbox` 확인을 승인 전에 할지 (bugs-1), 완료 조건으로 할지 (fresh-2) | 사람에게 물음 | 승인 질문 1. 실제 codex 호출이 허락되지 않아 승인 전에는 할 수 없음 |
| "새 요금은 없다"는 틀림 (fresh-2) | 받음, 선택은 사람에게 물음 | 도움말 11369540에서 확인하고 고침. 승인 질문 5 |
| 자율 작업이 한도를 많이 씀 (fresh-2) | 사람에게 물음 | 승인 질문 6. 추천은 첫 검토에만 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 먼저 `crossReview`에 `codex`를 직접 넣어 리뷰 5번을 해 보고, 받아들인 지적이 있을 때만 만듦 (fresh-2) | keep | 사람이 이미 만들기로 했고 실제 호출이 허락되지 않음. 승인 질문 1(나)의 실제 리뷰 1번으로 일부를 봄 |
| `/pmx-review codex on\|off`를 사람이 직접 치고 hook이 처리 (fresh-2) | keep | 질문 글을 견주지 않아도 되지만 사람이 고른 4①, 5①과 다르고 먼저 묻지도 못함 |
| 답을 `~/.pmaster/auto/<repoKey>/`에 저장 (fresh-2) | keep | 이미 막혀 있는 자리라 guard 변경이 줄지만 사람이 고른 1①과 다름 |

