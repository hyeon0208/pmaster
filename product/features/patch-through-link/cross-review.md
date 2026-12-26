## Review (plan) 2026-12-27 00:15 patch-through-link

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/guard.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**버그**

- **계획에서 수정:** “프로젝트 밖”의 의미가 모호합니다. 프로젝트 밖에 적힌 링크가 안을 가리키는 경우는 차단한다고 되어 있으므로, 통과 기준을 **적힌 경로와 실제 경로가 모두 프로젝트 밖인 경우**로 명시하세요. 보호되지 않은 패치의 통과 기준도 같은 맥락에서 확인 가능하게 적어야 합니다.
- **계획에서 수정:** 요약의 “지금 막는 것은 하나도 풀리지 않는다”에 비해 회귀 기준은 내부 링크가 밖을 가리키는 파이프 패치만 명시합니다. 읽을 수 없는 파일과 기존에 차단하던 다른 형태도 회귀 검증에 포함하세요.
- **계획에서 수정:** `git apply`와 `git am`도 변경 지점을 지난다고 했지만 수용 기준에 회귀 검증이 없습니다. 기존 차단·통과 동작을 확인하는 기준을 추가하세요.

**목표와 정책**

- **계획에서 수정:** 바깥 부모 폴더에서 실행하는 `patch`는 범위 밖인데, 요약은 폴더를 “어떤 표기”로 가리켜도 차단한다고 약속합니다. 요약에도 예외를 적고, `TASKS.md`에 별도 작업을 기록하는 완료 기준을 추가하세요.
- `product/PRODUCT.md` 내용이 제공되지 않아 제품 정책과의 일치 여부는 판단할 수 없습니다.

**보안과 데이터**

- **계획에서 수정:** `realish`가 존재하지 않는 경로나 해석할 수 없는 경로를 어떻게 처리하는지 명시해야 합니다. 해석 실패가 보호 대상 판정을 우회하지 않도록 기존 차단 동작을 유지하는 기준과 사례를 추가하세요.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 통과 기준의 "프로젝트 밖"이 모호함 (bugs-1) | 받음 | intent의 고침과 결정표에 "적힌 경로와 실제 경로가 모두 밖"이라고 적음. 완료 기준에도 같은 말을 씀 |
| 읽을 수 없는 파일 등 기존 차단도 회귀 확인 (bugs-1) | 받음(일부 이미 있음) | 둘째 항목이 없는 파일을 이미 봄. 표기가 같을 때의 꼴은 있는 시험 `git apply, git am and patch are checked by …`가 CI에서 지킴 |
| `git apply`·`git am`의 회귀 기준 (bugs-1) | 기준에는 넣지 않음 | 고치기 전에도 통과해 기준이 될 수 없음(red 확인). 있는 시험 `patches of protected files are blocked when the project's path goes through a link`가 지킴. intent에 적음 |
| 바깥 부모 폴더 예외를 요약에 적고 새 작업으로 등록 (bugs-1) | 받음 | 요약에 예외를 적고 T-191로 등록함 |
| 없거나 풀 수 없는 경로 (bugs-1) | 받음 | `realish`는 있는 가장 가까운 폴더까지 풀고, 풀지 못하면 적힌 그대로 돌려줌. 적힌 경로로도 견주므로 지금 막는 것은 그대로 막힘. 없는 폴더도 완료 기준에 넣음 |
| 성공 기준이 실제보다 넓음 (fresh-2) | 받음 | 요약을 실제로 되는 만큼으로 좁히고 세 경우를 범위 밖에 적음. 둘은 T-191에도 적음 |
| `gitTop`의 표기 맞춤이 겹침 (fresh-2) | 받지 않음 | 빼 보니 지금 막는 `git apply --directory=<밖을 가리키는 링크>`의 파이프 패치가 풀림. 그대로 두고 시험을 더함 |
| 새 함수 없이 `relIn`과 `realish`로 (fresh-2) | 받음 | 고침 절에 적음 |
| 실제 hook 입력으로 확인 (fresh-2) | 받음 | 첫 항목에 단계를 더함 |
| 링크를 시험이 직접 만들기 (fresh-2) | 받음 | 첫 항목의 단계에 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| `contextFor`에서 처음부터 실제 경로로 바꾸기 | keep | `-d <링크>`는 여전히 어긋나고 지금 막는 것이 풀림. 버린 방법에 적음 |
| 고치지 않기 | keep | 고침이 작고, 놓치면 조용히 지나감 |

