## Review (plan) 2026-12-29 15:51 leader-gaps

Reviewers: 2 (size small, range default from the autonomous run's start screen, risky: scripts/lib/auto/person-decides.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### 버그

- **계획 수정:** 거절 안내의 수용 기준에 `progress.md`의 `확인 못 함:` 기록이 빠져 있습니다. intent에 명시된 안내가 실제로 출력되는지 검증 항목에 추가하세요.
- **계획 수정:** 제목의 개행·보이지 않는 문자 처리 기준이 모호합니다. 어떤 문자를 제거하거나 공백으로 바꾸는지, 정규화 후 제목 비교와 작업 번호 검색에 모두 적용하는지 명시해야 우회 및 오탐 테스트를 만들 수 있습니다.

### 새 관점

- **사람의 결정 필요:** `depends` 설명에 등장하는 번호를 전부 의존성으로 해석하면 참고 문구가 실행 순서를 바꾸거나 순환 의존성을 만들 수 있습니다. 선택지는 ① 모든 번호를 해석, ② 의존성 번호와 설명을 별도 필드로 분리, ③ 기존처럼 명시된 번호만 허용하고 모호한 입력을 거절하는 것입니다. **③을 권장합니다.** 자동 추정보다 의도를 확인할 수 있고 변경 범위도 작습니다.

### 구조·운영

- **사람의 결정 필요:** `origin/main`을 읽지 못할 때 로컬만 보고 계속하면 다른 쪽에만 있는 사람의 결정을 놓칠 수 있습니다. 선택지는 ① 현재 계획대로 계속, ② 작업 추가를 중단하고 BLOCKED로 보고입니다. 사람의 결정을 대신하지 않는 목표에 맞춰 **②를 권장합니다.**
- **계획 수정:** `risky:` 안내가 실제 보안 검토 순서를 보장하는지, 리더에게 가능성만 설명하는지 불분명합니다. 후자라면 요약의 “보안을 먼저 본다”를 안내 수준으로 고치고, 전자라면 실제 순서에 대한 검증을 추가하세요.

사용: 에이전트·플러그인·스킬 없음. 참고: 제공된 intent와 acceptance 기준만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| `확인 못 함:` 안내가 기준에 없음 (bugs-1) | A | step에 더함 |
| 숨은 문자·줄바꿈을 어떻게 다루는지 (bugs-1, security-2) | A | 숨은 문자는 지우고 줄바꿈은 빈칸으로 바꾼 뒤 제목과 번호를 봄. step에 적음 |
| origin/main이 없을 때 거절 (bugs-1, security-2) | A | 의견 하나와 검토자 둘이 같음. 앞의 결정을 바꿈 |
| `risky:` 요약의 "먼저 본다"가 지나침 (bugs-1) | A | 안내받는다고 고침 |
| 꼬리표·대소문자·마침표만 다른 제목, `[decision]`을 붙인 제목 (security-2) | A | step에 더함 |
| 실행기의 `takeAdded`에서도 판단 (security-2) | R | 리더의 실수를 막는 겹임. 한계를 intent와 위키에 적음 |
| 보안 세부를 적지 말라는 말 확인 (security-2) | A | step에 더함 |
| 거절이 사람에게 보이지 않을 수 있음 (security-2) | A | `log.jsonl`에 남기고 정책 페이지에 적음. 보고서의 새 칸은 만들지 않음 |
| `files`에 CHANGELOG와 정책 페이지 (security-2) | A | 더함 |
| U+2028, CR만 있는 줄바꿈 (security-2) | 일부 A | CR은 같은 곳에서 함께 고침. U+2028은 드묾 |
| `login (T-2)`처럼 이름과 번호가 섞인 depends (security-2) | R | 드묾. 범위 밖에 적음 |
| verify의 테스트 개수 하한 (security-2) | A | 테스트를 나누고 하한을 올림 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| depends에 글이 붙으면 거절하거나 칸을 나눔 (bugs-1) | 그대로 | 의견 셋이 번호를 골라내는 쪽. 모델이 쓰는 파일이라 거절하면 한 번 더 돌 뿐임 |

