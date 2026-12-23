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

## Review (code) 2026-12-23 12:18 subscription-reviewers

Reviewers: 4 (size large, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, tests | chief architect | Claude sub-agent |  |
| goal-3 | goal | senior product manager (PM) | Claude sub-agent |  |
| structure-4 | structure | tech lead (project rules and reference code) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 로그아웃이나 API 키 로그인에서는 `--again`이 질문을 내지 않아 끌 수 없음 (goal-3) | accepted | 재현함. 이미 켜져 있으면(저장된 답이나 `crossReview`) 로그인과 상관없이 질문을 냄. 테스트 더함 |
| 질문 글에 `~/.codex/AGENTS.md`와 스킬 이름도 간다는 말이 없음 (goal-3, bugs-1) | 사람에게 물음, 승인받아 고침 | 맞는 지적. 승인된 글이라 혼자 바꾸지 않고 물음. 2026-12-23에 승인받아 세 언어에 한 줄 더함(intent의 "질문 글에 더한 한 줄"). `docs/configuration.md`, ADR 0021, CHANGELOG에는 이미 적혀 있음 |
| 실제 `codex exec`가 새 인자로 답하는지 모름 (goal-3, fresh-2) | accepted (글만) | 실제 리뷰는 승인 범위("이 저장소의 변경뿐")를 넘게 되어 돌리지 않음. CHANGELOG에 가짜로만 시험했다고 적고, 돌릴지는 사람에게 물음 |
| 리더의 기획 리뷰에서 난 실패를 실행기가 모름 (goal-3) | accepted | 승인된 "한 번 실패하면 그 실행에서는 그만"과 어긋남. 표시를 실행 폴더의 파일 `codex-failed`로 바꿔 두 쪽이 함께 봄 |
| 실패한 뒤의 작업 보고에 Codex가 빠진 이유가 없음 (goal-3) | accepted | 작업마다 "앞서 실패해 부르지 않음"을 적음 |
| `/pmx-auto`만 쓰는 사람에게 켜는 법을 알리지 않음 (goal-3) | accepted | `docs/configuration.md`에 한 줄 |
| 한국어·중국어 보고서에서 Codex가 빠진 이유가 영어 (goal-3) | rejected | 다른 모델이 빠진 이유와 `codex`의 오류 글도 영어 그대로 적는다. 이것만 번역하면 표가 둘이 된다. 앞의 이름표는 세 언어임 |
| 실행에서 뺀 Codex가 `scripts/cross-review`로는 불림, 같은 규칙이 네 곳에 있음 (structure-4) | accepted | 재현함. `codexAnswer`를 `subscription.mjs`로 옮겨 두 명령이 함께 쓰고, decide도 `withCodex`를 씀 |
| 설정 파일이 깨지면 "쓰지 않기"가 사라짐 (structure-4, fresh-2) | accepted | 재현함. 파일이 없을 때만 답 없음이고, 읽지 못하면 Codex를 부르지 않음. `install/wizard.mjs`가 깨진 파일을 덮어쓰는 것은 승인된 목록 밖이라 두고 ADR에 한계로 적음 |
| 질문 글을 바꾸고 판 번호를 잊을 수 있음 (structure-4) | accepted | 세 언어 글의 해시와 판 번호를 테스트에 고정 |
| 새 guard 규칙이 AGENTS.md 표와 topic에 없음 (structure-4) | accepted | 표에 한 줄(AGENTS.md는 보호 파일이 아님), topic 고침 |
| `subscription.mjs`가 맡은 일이 많음 (structure-4) | next | 나누려면 새 보호 파일이 필요해 승인된 목록 밖. 보고서에 적음 |
| `node hook.mjs --check`가 guard를 지나 답을 저장함 (bugs-1) | accepted | 재현함. `node --check <파일>` 꼴만 허용 |
| `GIT_DIR`로 다른 저장소의 "쓰기"를 빌림 (bugs-1) | accepted | guard가 `GIT_DIR`, `GIT_COMMON_DIR`, `GIT_WORK_TREE`를 바꾼 리뷰를 막음. `repoKey`(`auto/state.mjs`)는 목록 밖이라 그대로 |
| `PMX_AUTO_RUN`을 붙이거나 지우면 "쓰지 않기"가 풀림 (bugs-1) | accepted | 실행 기록이 없으면 부르지 않고, guard가 이 변수 바꾸기를 막음 |
| 보안 관점을 맡은 Codex가 빠진 파일을 모르고 통과시킴 (bugs-1) | accepted | 뺀 비밀 파일의 이름을 바깥 모델에 알리고, Claude 검토자에게는 보안까지 직접 읽으라고 함 |
| 작업 파일의 `subscription: false`가 프로젝트의 Codex를 말없이 끔 (bugs-1) | accepted | 시작 화면의 "알아 둘 것"에 나옴. 승인된 기준의 "줄 없음"(Codex가 자리를 맡는다는 줄)은 그대로 |
| `codex`에 실행 권한이 없으면 오류로 끝남 (bugs-1) | accepted | 이유 한 줄로 바꿈 |
| `{ …; }`, `( … )`, `if`, `env -S`는 guard를 지나감 (bugs-1) | accepted (글만) | 확인함. `{ git push origin main; }`도 지나가는 전부터 있던 구멍. ADR에 한계로 적고 다음 작업으로 사람에게 물음 |
| `npx eslint <hook>`, `time cat <hook>`이 막힘 (bugs-1) | accepted | 읽기만 하는 도구는 지나감 |
| 안전 동작 7개를 지워도 테스트가 통과함 (fresh-2) | accepted | 테스트를 더하고, 복사본에서 7개와 guard 하나를 망가뜨려 모두 실패하는 것을 봄 |
| "첫 검토"를 `task.need`로 짐작함 (fresh-2) | accepted | 답을 받은 뒤 적는 `task.codexAsked`로 바꿈 |
| 다시 보기: `npx -y node@22 <hook>`, `npx vite-node <hook>`이 guard를 지나감. `npx eslint`를 풀어 준 수정이 만든 구멍 (bugs-1) | accepted | 재현함. `npx` 바로 뒤가 `eslint`, `prettier`, `biome`일 때만 지나감. 다른 꾸러미를 가리키는 이름(`eslint@npm:node@22`, `someone/eslint`)은 막음 (bugs-1, fresh-2) |
| 다시 보기: Claude에게 `.env`도 직접 읽으라고 함 (bugs-1) | accepted | 열지 말고 커밋해도 되는지만 보라고 바꿈 |
| 다시 보기: 실패 표시를 쓰지 못하면 리뷰가 종료 코드 1로 끝남 (bugs-1) | accepted | 재현함. Claude가 자리를 맡고 이유에 `not kept for the run`이 붙음 |
| 다시 보기: 뒤 작업의 보고에 실제 이유가 없음 (goal-3, bugs-1) | accepted | `codex-failed`에 적힌 이유를 함께 적음. 리더가 제한 시간을 줄여 실패시켜도 보고서에 보임 |
| 다시 보기: `scripts/review code`는 뺀 비밀 파일을 검토자에게 알리지 않음 (bugs-1) | accepted | 두 흐름이 같은 함수(`withheldText`)로 알림 |
| 다시 보기: 제한 시간 테스트가 바쁜 컴퓨터에서 실패함 (bugs-1, fresh-2) | accepted | 1.5초가 로그인 확인에도 걸림. 8초로 늘림 |
| 다시 보기: 모르는 실행을 "쓰지 않기"로만 시험함, `header`·`multiSelect`와 "쓰기는 `scripts/review`만"에 테스트 없음 (fresh-2) | accepted | 테스트 더함 |
| 다시 보기: 질문 글이 스킬 이름만 말하고, 함께 가는 설명과 파일 경로는 말하지 않음 (bugs-1) | 사람에게 물음, 승인받아 고침 | Codex main 소스(Context7)에서 확인. 0.163.0에서는 확인하지 못함. 문서의 "끄는 설정을 찾지 못함"도 전역 지침에만 맞게 고침 |
| 다시 보기: JSON은 맞지만 모양이 틀린 설정 파일은 답 없음으로 봄 (structure-4) | rejected | 손으로 고쳐야 생기고, 구독 중인 Codex는 켜지지 않음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| Codex 실행을 `codex-cli.mjs` 한 파일로 | next task(사람에게 물음) | 새 보호 파일이라 승인된 목록 밖. 지금 동작은 같음 |
| 답을 `stateDir(root)`에 저장 | keep | 저장 위치는 사람이 고름(답 1①) |
| 답을 적용하는 곳을 하나로 | change now (일부) | `codexAnswer`와 `withCodex`로 모음. 실행기의 "첫 검토에만"은 실행기에만 있는 규칙이라 `roundModels`에 남김 |
| 사람이 친 명령으로 답 받기 | keep | 검토자 수와 함께 묻는 것이 승인된 방식(답 3②) |
