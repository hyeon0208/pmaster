## Review (plan) 2026-12-30 11:02 runner-files

Reviewers: 3 (size large, range default from the autonomous run's start screen, risky: scripts/lib/auto/)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, structure | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |
| fresh-3 | fresh, tests | chief architect | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

검토 결과, 승인 전에 아래 기준을 보완해야 합니다.

**계획에서 수정**

- `changed-together`는 머지된 작업의 PR이 반드시 `run.merged`에 있어야 한다면서, 사람이 먼저 머지한 PR은 제외합니다. 두 조건이 충돌합니다. 실행기가 머지한 작업에만 기록 일치 조건을 적용하고, 사람이 먼저 머지한 작업의 상태와 기록을 별도로 검증하세요.
- `Runner.change`는 실패하거나 Promise를 반환하면 저장하지 않는다고만 정합니다. 변경 함수가 그 전에 메모리 상태를 일부 수정했다면 이후 저장에서 그 부분이 남을 수 있습니다. 실패 시 메모리 상태도 이전 상태로 유지한다는 기준과 이를 확인하는 테스트를 추가하세요.
- 성공 기준에는 회차 코드를 `main.mjs` 없이 독립 시험한다고 되어 있지만, 회차 실행 자체를 검증하는 수용 항목이 없습니다. 최소 객체로 회차 함수를 호출하고 주요 결과를 확인하는 항목을 추가하세요.
- `schedule-alone`의 “하나씩 시작”은 동시 실행을 순차 실행으로 바꾸라는 뜻으로 읽힐 수 있습니다. 기존 동시성 제한 안에서 **시작 대상의 선택 순서**를 검증한다고 명시하세요.

**사람의 결정 필요**

- `Runner.change`가 Promise를 거절할 때 이미 시작된 비동기 작업의 부작용까지 막아야 하는지 정해야 합니다. 선택지는 동기 변경 함수만 허용하는 계약을 두는 것과, 비동기 부작용까지 방지하는 더 강한 격리를 구현하는 것입니다. **동기 함수만 허용하는 계약**을 권합니다. 동작을 유지하는 이번 분리 작업에 더 적합합니다.

제품 정책 적합성은 `product/PRODUCT.md` 내용이 제공되지 않아 판단할 수 없습니다. 제공된 목표인 동작 유지와 파일 분리는 위 수정으로 검증 가능해집니다.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance criteria만 검토했습니다.

#### security-2: Claude sub-agent

막을 문제는 없음. 계획에서 고칠 것: (1) `change`가 오류·promise로 끝나면 메모리의 `run`은 이미 일부 바뀌어 다음 `save()`가 저장할 수 있음 (2) `merge-alone`에 사람의 정지와 `shared.look()`이 빠짐 (3) "바꾸고 바로 저장"과 "저장하는 때는 그대로"가 `hold`, `startSkipped`, 한 번 더, `finishMerged`, `reconcile`에서 부딪힘. 바꾸기마다 표로 정할 것 (4) `through-runner`가 `merge`, `finishMerged`, `notToPush`, `turn`을 보지 않음 (5) `no-way-back`은 표와 `paths`를 둘 다 빠뜨리면 통과함. 최소 연결을 고정할 것 (6) git 안전 설정은 `runner-git.mjs`에만 둘 것 (7) 기계 비교의 명령과 결과를 남길 것 (8) 실행기 페이지의 `this.…`와 `HOLD` 주석도 맞출 것. 사람이 정할 것 없음.

#### fresh-3: Claude sub-agent

방향은 맞고 고친 뒤 승인. fresh: (1) `Runner.change`는 약속을 못 지킴. 대안은 `recordMerged` 하나를 `finishMerged`와 `reconcile`이 함께 쓰는 것. 표를 유지하면 `noteMergedEarly`와 main 실패로 `todo`가 되는 자리도 넣거나 뺀 까닭을 적을 것 (2) 읽을 페이지가 주는지 기준에 없음. tests: (3) `through-runner`는 `Runner`로 부르면 지금도 통과함. 새 파일의 함수를 직접 부를 것 (4) `changed-together`의 1·3단계는 지금도 참이고, 1단계는 사람이 먼저 머지한 PR과 어긋나며, `reconcile`은 `allFacts`를 채우지 않음 (5) `rounds.mjs`의 항목이 없음 (6) 기계 비교의 명령을 남길 것. 사람이 정할 것: 규칙 충돌(리팩터링에 새 기준과 테스트 3개 수정, 추천은 이번만 예외), PR 나누기(추천은 옮기기만 먼저).

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| `run.merged`와 사람이 먼저 머지한 PR (bugs-1, fresh-3) | 고침 | "실행기가 머지한 작업"으로 좁힘 |
| `change`가 실패하면 반만 바뀐 값 (bugs-1, security-2, fresh-3) | 일부 고침 | async 함수는 부르기 전에 거절하고, 바꾸는 함수는 실패하지 않는 대입만 끝에 몰아 함. 되돌리기는 넣지 않음: 작업 객체를 여러 곳이 함께 가리켜 더 위험함 |
| 회차의 완료 기준 (bugs-1, fresh-3) | 고침 | `round-alone`을 더함 |
| "하나씩 시작"의 뜻 (bugs-1) | 고침 | 함께 도는 수 1과 2를 모두 시험함 |
| promise의 부작용 (bugs-1) | 권한 답 | 동기 함수만 받음 |
| `merge-alone`의 정지와 git 설정 (security-2) | 고침 | 정지 세 자리와 `shared.look()`을 더함 |
| 저장하는 자리 (security-2) | 고침 | intent에 표를 둠 |
| `through-runner`의 범위 (security-2, fresh-3) | 고침 | 새 파일을 직접 부르고, 세 파일이 서로의 함수를 가져다 쓰지 않는지 봄. `turn`, `merge`, `notToPush`는 실행기를 통째로 돌리는 기존 테스트가 바꿔 끼움 |
| 위키 연결과 페이지 수 (security-2, fresh-3) | 고침 | 최소 연결과 "`main.mjs`보다 적음"을 고정함 |
| git 안전 설정 한 곳, 기계 비교의 증거, 문서의 `this.…` (security-2, fresh-3) | 고침 | intent와 문서 커밋에 넣음 |
| 리팩터링에 새 완료 기준 (fresh-3) | 그대로 | 자율 작업의 머지 관문은 완료 기준이 없으면 받지 않음. PR에 적음 |
| PR 나누기 (fresh-3) | 그대로 | 작업 줄이 둘 다 청함. 커밋을 나누고 옮긴 글을 견준 결과를 PR에 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| `change`와 표 대신 `recordMerged` 하나 | keep | 작업 줄이 "함수 하나로 바꾸고 저장함"을 청함. 바꾸기는 지금 있는 자리에만 쓰고 새 규칙은 만들지 않음 |

