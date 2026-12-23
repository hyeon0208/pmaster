## Review (plan) 2026-12-23 01:17 ai-docs-english

Reviewers: 1 (size tiny, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 스킬에 한국어 틀과 문장이 있어 "영어로만"과 모순 (bugs-1) | accepted | 사람에게 보일 글은 예외로 적음 |
| 번역본이 있다고 보는 기존 테스트 둘 (bugs-1) | accepted | 범위에 넣음 |
| topics, adr, product/experts의 경계 (bugs-1) | accepted | docsLanguage 문서라고 적음 |
| aden-rule이 느슨함 (bugs-1) | accepted | 대상 목록과 예외까지 확인 |
| ADR 0012 확정은 주제가 다름 (bugs-1) | accepted | 따로 커밋, 확인 방법을 적음 |
| 지운 뒤 Languages: 줄이 깨진 링크로 남음 (bugs-1) | accepted | 실패 메시지와 CHANGELOG에 적음 |
| 연결된 프로젝트의 자기 규칙에도 영어를 요구할지 (bugs-1) | 추천안(요구하지 않음) | 사람이 정하지 않음. 보고에 남김 |

### Fresh start decision

| Alternative | Choice | Reason |
|---|---|---|
| check:docs 대신 테스트로만 막기 | keep | 작업 지시가 check:docs를 정함 |

## Review (code) 2026-12-23 01:21 ai-docs-english

Reviewers: 5 (size large, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, screen | chief architect | Claude sub-agent |  |
| goal-3 | goal | senior product manager (PM) | Claude sub-agent |  |
| structure-4 | structure | tech lead (project rules and reference code) | Claude sub-agent |  |
| security-5 | security | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| `KO`, `zh-Hans`, `korean` 같은 이름이 차단을 지나감 (bugs-1, security-5) | accepted | pmaster에서는 `<이름>.<무엇>.md`를 모두 거절하고 테스트에 넣음 |
| 날짜 줄이 없는 번역본의 안내를 확인하지 않음 (bugs-1) | accepted | 테스트에 넣음 |
| 패치에 증명이 없음 (bugs-1, structure-4) | accepted | 번역본을 지운 커밋을 기준으로 prove-check를 돌림. 이유를 progress.md에 적음 |
| 규칙 표가 실제 검사보다 강하게 말함 (goal-3, structure-4, fresh-2) | accepted | 다른 프로젝트에서는 막지 않고 견주기만 한다고 고침 |
| 승인 줄이 실제 승인보다 넓게 읽힘 (goal-3, security-5) | accepted | 범위를 줄 앞에 적고, 사람이 확인할 것을 따로 적음 |
| 패치가 브랜치와 함께 전달되지 않음 (goal-3, structure-4) | accepted | progress.md와 보고에 경로와 순서를 적음. 자리는 작업 지시가 정함 |
| pmaster 판별이 폴더 이름에 달림 (structure-4, security-5) | accepted | install.mjs 파일로 판별하고, 저장소에는 있고 프로젝트에는 없다는 단언을 더함 |
| 삭제 안내가 줄마다 되풀이됨 (fresh-2) | accepted | 끝에 한 번만 알림 |
| `.ko.md`만 지우면 영어판에 깨진 링크가 남음 (fresh-2) | rejected | 안내와 CHANGELOG가 둘을 함께 지우라고 말함. 링크 검사는 이 작업의 범위 밖 |
| ADR 0012의 확정을 저장소만으로 확인할 수 없음 (security-5) | rejected | 작업 지시에 있음. 병합하는 사람이 PR에서 다시 봄 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 연결된 프로젝트에서 참고 문서의 번역본을 견주지 않음 | keep | 어긋난 번역본을 알리지 않게 되어 지금의 검사가 약해짐. 사람이 바꿀 수 있어 보고에 남김 |
| AI 전용 경로 전체(스킬, 전문가 가이드 등)에서 번역본을 막음 | keep | 작업에 적힌 범위는 `docs/reference-code/`. 사람이 정할 것으로 보고에 남김 |

