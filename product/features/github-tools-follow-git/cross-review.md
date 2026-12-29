## Review (plan) 2026-12-29 18:00 github-tools-follow-git

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/guard.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**bugs**

- **계획 수정:** “읽는 호출은 통과”와 “기존에 막던 쓰기는 지정된 예외만 풀림”이 충돌할 수 있습니다. 읽기 호출을 기존 차단 여부와 관계없이 통과시키는지 명시하고, 기존 차단 읽기 사례도 회귀 검사에 넣으세요.
- **계획 수정:** `pulls` 쓰기를 PR 생성·브랜치 갱신으로 분류하면서 리뷰는 `autoPush=false`에서 계속 막는다고 합니다. PR 수정·닫기, 리뷰, 줄 댓글 각각의 판정을 표와 테스트에 명시하세요.
- **사람의 결정 필요:** 주소 전체가 변수인 호출의 `sha`, `head`만으로 차단하면 댓글 등 무관한 쓰기도 막힐 수 있습니다. 불확실한 호출을 차단할지, 통과시킬지 선택해야 합니다. **권장:** 차단하되 허용되는 댓글 기준과 충돌하지 않도록 예외 및 한계를 명시하세요.
- **계획 수정:** `update_pull_request_branch`는 대상 브랜치 이름을 확인할 수 없는 경우에도 통과하는 것처럼 보입니다. `main`·`dev` 보호 규칙의 적용 대상과 확인 불가 시 판정을 정하고 테스트하세요.

**fresh**

- **사람의 결정 필요:** MCP와 API를 개별 분류하는 대신 GitHub 쓰기 전체를 승인 대상으로 묶거나, 현재처럼 push·PR 관련 동작만 분류할 수 있습니다. **권장:** 후자를 유지하되 “GitHub에 아무것도 올리지 않는다”는 기대를 “push·PR 관련 동작”으로 좁히세요. 현재 이슈·댓글 등은 허용됩니다.

**structure**

- **계획 수정:** 서버 이름에 `github`가 포함되거나 `owner`와 `repo`가 있다는 조건은 GitHub 외 도구를 잘못 분류할 수 있습니다. 식별 근거와 오분류 시 정책을 명시하세요.
- **계획 수정:** `gh` 계정 선택 기준과 환경변수 토큰·여러 호스트의 우선순위를 정의하세요. 인증 확인 실패와 GitHub 연결 실패도 구분 가능해야 합니다.
- **계획 수정:** `1,054개` 비교는 개인 컴퓨터에 의존합니다. 재현 가능한 익명화 사례와 판정 기준을 완료 조건에 추가하세요.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 계획과 완료 기준만 검토했습니다.

#### security-2: Claude sub-agent

판정: 수정 후 승인. 아래는 지적을 줄인 것이고, 우회하는 방법은 적지 않음.

**security**

- **계획 수정 (높음):** 원격 브랜치를 바꾸는 길 몇 개가 표에 없음.
- **계획 수정 (높음):** GitHub의 AI에게 맡겨 PR을 여는 길이 표에 없음.
- **사람의 결정 필요:** PR 브랜치 맞추기는 `dev`에 쓸 수 있음. 권장: 늘 막고 로컬에서 합친 뒤 `git push`를 안내.
- **사람의 결정 필요:** gist와 릴리즈 파일은 비밀 값 검사를 지나지 않음. 권장: 늘 막음.
- **사람의 결정 필요:** PR 승인의 판정이 도구마다 다름. 권장: 승인만 모든 도구에서 막음.

**goal**

- **계획 수정 (중간):** "`main`과 `dev`는 늘 막음"이 PR의 head인지 base인지 모호함.
- **계획 수정 (낮음):** `?`가 시작을 막는지 적지 않음.

**tests**

- **계획 수정 (중간):** 지금 막는 쓰기가 풀리지 않는지 기준이 확인하지 않음. 쓰기의 표를 테스트로 고정할 것.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 읽는 호출과 막던 쓰기 (bugs-1) | 고침 | 막히던 읽기도 통과한다고 적음. 테스트에 있음 |
| PR 고치기, 리뷰, 줄 댓글의 판정 (bugs-1) | 고침 | 표에 줄을 더함 |
| 변수 주소의 `sha`, `head` (bugs-1) | 고침 | 막는 쪽을 고르고 댓글이 통과하는 까닭과 한계를 적음 |
| PR 브랜치 맞추기 (bugs-1, security-2) | 고침 | 늘 막고 `git push`를 안내. AGENTS.md의 규칙이 먼저임 |
| MCP 서버 알아보기 (bugs-1) | 고침 | 근거와 틀릴 때의 방향을 적음 |
| 계정 고르기와 실패 구분 (bugs-1) | 고침 | `gh`가 고르는 계정. 로그인 없음과 답 없음은 기준에 있음 |
| 1,054개 비교 (bugs-1), 쓰기의 표 (security-2) | 고침 | 완료 기준에 표를 넣고 비교는 덤으로 둠 |
| 원격 브랜치를 바꾸는 다른 길 (security-2) | 고침 | 표와 기준에 더함 |
| GitHub의 AI에게 맡기기 (security-2) | 고침 | autoPush를 따름. 표와 기준에 더함 |
| head와 base (security-2) | 고침 | 만들거나 옮기는 브랜치에만 적용한다고 적음 |
| gist와 릴리즈 파일 (security-2) | 일부 고침 | gist는 늘 막음. 릴리즈는 범위 밖에 적음 |
| PR 승인 (security-2) | 고치지 않음 | 새 정책이라 사람이 정할 것. 틀린 근거는 고침 |
| `?`의 뜻 (security-2) | 고침 | 시작을 막지 않는다고 기준에 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| GitHub 쓰기 전체를 하나의 승인으로 묶기 (bugs-1) | keep | 이슈와 댓글까지 막혀 평소 일이 멈춤. 약속하는 말을 커밋과 PR로 좁힘 |

