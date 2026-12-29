## Review (plan) 2026-12-29 13:08 report-gaps

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/auto/ci.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**판정: 승인 전에 아래 공백을 결정하거나 계획에 반영해야 합니다.**

### 버그 관점

- **계획 수정:** 두 증거 중 하나만 없거나 손상된 경우가 빠졌습니다. 유효한 증거의 이름은 보존하고, 누락된 증거 때문에 결과가 불완전하다고 표시하는 기준과 검증을 추가하세요.
- **계획 수정:** 검사에서 CI 실행 번호를 얻지 못하거나 여러 실행이 연결된 경우의 링크 표시 기준이 없습니다. 잘못된 실행을 추측해 연결하지 말고, 확인 가능한 검사 정보와 링크를 표시하도록 정하세요.
- **계획 수정:** 작업이 시작됐지만 PR이 없을 수 있는데, 미완료 작업마다 PR을 요구합니다. PR이 없으면 없다고 표시하고 이어서 하는 방법을 적도록 기준을 바꾸세요.
- **계획 수정:** audit 실행 자체의 오류와 audit이 문제를 발견한 경우를 구분하지 않습니다. 오류도 미완성으로 표시하되, 발견된 파일·이유가 없으면 실행 오류와 확인 명령을 표시하도록 추가하세요.
- **계획 수정:** 60,000자 제한에서 안내가 남는다는 조건만 있고, 안내 자체가 길어지거나 다른 필수 내용과 충돌할 때의 절단 우선순위가 없습니다. 안내 공간을 먼저 확보하고 나머지를 절단하는 기준을 명시하세요.

### 새로운 출발 관점

- **사람의 결정 필요:** CI 증거를 내려받아 보고서에 이름을 복사하는 기능이 꼭 필요한가요? 대안은 실패 검사와 정확한 CI 링크만 보고서에 넣는 것입니다. **추천:** 아침에 GitHub을 열지 않는 목표가 필수라면 현재 방식을 유지하고, 그 목표가 양보 가능하면 링크만 제공해 구현과 유지 비용을 줄이세요.

### 구조·운영 관점

- **계획 수정:** 압축 크기 제한만으로는 압축 해제 후 크기와 파일 수가 제한되지 않습니다. 추출 전 경로 검증, 압축 해제 크기·파일 수 제한, 다운로드 시간 제한을 정하고 실패 시 기존 대체 표시로 넘어가는 검증을 추가하세요.
- **계획 수정:** 증거 수집 실패가 작업 진행을 바꾸지 않는다는 조건에 더해, 실패 원인을 추적할 수 있는 간결한 경고 로그와 시간 제한을 명시하세요.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance 기준만 검토함.

#### security-2: Claude sub-agent

1. 증거는 있는데 이름이 없는 경우(audit, 비밀 값 검사, commit status만 실패)가 빠짐
2. 풀었을 때의 크기 제한이 없음
3. audit이 찾은 글의 공개 규칙이 없음. 돌지 못한 audit을 구별해야 함
4. 링크를 저장하지 말고 실행 번호만 저장해야 함
5. 답 없는 다운로드의 전체 시간 제한이 없음
6. 읽을 `result.json`이 여럿일 때가 정해지지 않음
7. 비밀 값 모양의 이름 하나로 이슈 전체가 안내 한 줄이 됨
8. 테스트 파일이 생기면 이름이 맞는 테스트가 없어도 통과함
9. 먼저 머지된 PR이 있는데 작업이 보류되면 되돌리기 안내가 빠질 수 있음

사람이 정할 것: 없음. audit 실패만으로 고치는 작업을 만들지 않는 결정에 동의.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 한 증거만 없거나 깨진 경우 (bugs-1) | accepted | 있는 이름은 싣고 나머지는 검사 이름과 못 가져왔다는 말 (`ci-names-missing`) |
| CI 실행 번호를 모르는 경우의 링크 (bugs-1) | accepted | 그 커밋의 검사 화면을 가리킴 (`ci-names-missing`) |
| PR이 없는 끝나지 않은 작업 (bugs-1) | accepted | PR은 있을 때만 적음 (`unfinished-told`) |
| audit이 돌지 못한 경우 (bugs-1, security-2) | accepted | 그때 한 말을 적음 (`final-audit`) |
| 안내의 자리를 먼저 잡기 (bugs-1) | accepted | 나머지를 자르고 안내를 붙임 (`undo-once`) |
| 푼 크기와 파일 수 제한 (bugs-1, security-2) | rejected | 증거를 만드는 코드는 이 컴퓨터에서도 같은 권한으로 이미 돎. 받는 크기와 시간만 제한 |
| 까닭을 로그에 남기기 (bugs-1) | accepted | `ci-failed` 한 줄 |
| 증거는 있는데 이름이 없음 (security-2) | accepted | GitHub 검사의 이름과 링크 (`ci-names-missing`) |
| audit 글의 공개 규칙 (security-2) | accepted | 실패한 검사의 이름과 같은 길로 실음 (`final-audit`) |
| 실행 번호만 저장 (security-2) | accepted | 정수만 저장하고 이 저장소의 주소에서만 읽음 (`ci-names-kept`) |
| 답 없는 다운로드 (security-2) | accepted | 한 번 답이 없으면 더 묻지 않음 (`ci-names-missing`) |
| 여러 `result.json` (security-2) | accepted | 모두 합침 (`ci-names`) |
| 비밀 값 모양의 이름 (security-2) | accepted | 이름만 빼고 다시 만듦 (`ci-names-public`) |
| 빈 통과 (security-2) | accepted | 일곱 이름의 테스트를 첫 커밋에 넣고 하나씩 실패를 확인 |
| 먼저 머지된 PR과 안내 (security-2) | accepted | main에 들어간 PR이 있으면 실음 (`undo-once`) |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 이름 없이 실패한 검사와 CI 링크만 싣기 (bugs-1) | keep | 작업의 요청이 테스트 이름을 싣는 것이고 목표가 보고서만 보고 아는 것임. 받지 못하면 이 대안대로 됨 |

