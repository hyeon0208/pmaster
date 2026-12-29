## Review (plan) 2026-12-30 06:17 wiki-finished-plans

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: product/features/three-security-findings)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**승인 전에 정리할 사항이 있습니다.** 삭제 범위와 검증 기준이 충돌해 실행 결과를 일관되게 판정하기 어렵습니다.

### 버그

- **계획 수정:** 원본 대조 범위가 충돌합니다. 본문은 *절마다* 기록하고, 기준은 *모든 줄*을 덮도록 요구합니다. 파일별 줄 범위가 빈틈없이 이어져야 하는지 명시하고 두 문서를 일치시키세요.
- **계획 수정:** ADR은 범위 밖에서 승인된 기록을 고치지 않는다면서, 다른 곳에서는 기존 경로를 새 경로로 바꾸도록 요구합니다. 예외로 수정할 문장과 유지할 예시를 구분하고 `links-follow`에도 반영하세요.
- **계획 수정:** 삭제 전 독립 검토 순서를 검증하는 근거가 없습니다. `progress.md`에 검토자, 대조한 원본 커밋과 대상, 결과 및 삭제 전 완료 시점을 기록하도록 정하세요.
- **계획 수정:** 미완료 작업이 참조하거나 “확인: 아직”이 남은 기능은 지우지 않는다는 규칙과 10개 폴더의 일괄 삭제 기준이 충돌할 수 있습니다. 실행 전 해당 조건을 검사하고, 걸린 기능은 제외하거나 선행 작업을 해결한 뒤 삭제하도록 기준을 정하세요.

### 새로운 관점

- **사람의 결정 필요:** 원본 삭제가 목표에 필요한지 선택하세요. 선택지는 ① 위키 이전 후 삭제, ② 원본을 보관하되 검색에서 제외하고 위키로 안내입니다. **②를 권장합니다.** 과거 결정의 맥락을 쉽게 확인하면서 오래된 내용의 검색 혼선을 줄일 수 있습니다.

### 구조와 운영

- **계획 수정:** 150KB 이내라는 분할 근거와 달리 두 주제가 151KB입니다. 단위와 측정 대상 파일을 정의하고, 상한이 필수라면 다시 나누세요.
- **사람의 결정 필요:** 이번 실행에서 후속 두 주제를 추가한다는 결정과 나머지 10개가 범위 밖이라는 문구의 관계가 불명확합니다. 작업 등록만 할지, 실제 이전까지 수행할지 정해야 합니다. **등록만 하고 실행은 별도 작업으로 분리**하기를 권장합니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 `intent.md`, `acceptance.json` 텍스트만 검토했습니다.

#### security-2: Claude sub-agent

지적 7개. 사람의 결정이 필요한 것은 없다고 답함. 내용과 결정은 아래 표에 있음.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 절마다인지 줄마다인지 (bugs-1) | 받음 | 모든 줄을 줄 범위로 덮는다고 적음 |
| 결정 기록의 경로를 고치는 예외 (bugs-1) | 받음 | 내용은 고치지 않고 지운 파일을 가리키는 경로만 바꾼다고 적음 |
| 대조와 삭제의 순서 (bugs-1) | 받음 | 기록에 적을 것을 정하고, 대조 기록 커밋 뒤에 지우는 커밋을 따로 만듦 |
| 끝나지 않은 작업이 쓰는 기능 (bugs-1) | 받음 | 10개를 확인해 결과를 적음. 걸린 것 없음 |
| 원본을 두고 검색에서만 빼기 (bugs-1, 사람이 정할 것) | 받지 않음 | 사람이 승인한 기획이 대조한 뒤 지우기로 정함. git 기록에 남음 |
| 150KB와 151KB (bugs-1) | 받음 | "150KB쯤"과 재는 파일을 적음 |
| 두 주제를 더하는 것과 범위 밖 (bugs-1, 사람이 정할 것) | 받음 | 저마다 다른 작업과 PR이라고 적음 |
| `questions-review.md`가 빠짐 (security-2) | 받음 | 맞음. 원본 27개로 고치고 나머지 주제의 방법에도 `questions*.md`를 적음 |
| `readable-code`는 T-108 뒤 (security-2) | 받음 | 맞음. 승인된 기획대로 T-249에서 빼고 T-252로 미룸 |
| 빈틈의 꼴이 새로 적혔는지 보는 것 (security-2) | 받음 | 대조의 확인 항목과 기준에 넣음 |
| 한 줄로 덮는 `moved.md` (security-2) | 받음 | 이유가 "낡음"뿐이거나 없는 파일을 대면 시험이 실패함 |
| T-023의 설계 (security-2) | 받음 | 버린 방법을 옮기고 T-023의 줄에 두 페이지를 적음 |
| `docs/adr/0062`와 `PLAN.md` (security-2) | 받음 | 기준에 넣음 |
| 남는 `progress.md`가 가리키는 수 (security-2) | 받음 | 옮길 곳을 정함(`lessons/guard.md`) |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 원본을 보관하고 검색에서만 빼기 (bugs-1) | keep | 사람이 승인한 기획대로 지움 |

