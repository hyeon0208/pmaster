## Review (plan) 2026-12-30 05:24 wiki-lint

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: 머지를 막는 문서 검사(check:docs)에 조건을 더할 수 있음)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### 버그 관점

- **fix in the plan:** 견준 줄의 커밋이 이미 유효한데 그 뒤 코드가 바뀐 경우, 단순히 줄을 커밋해도 목록에서 빠진다는 기준과 다시 나온다는 기준이 충돌한다. “견준 커밋 이후 관련 코드 변경이 없으면 빠진다”로 명시한다.
- **fix in the plan:** 잘린 Git 기록은 무조건 종료 코드 2라고 하면서, 견준 커밋을 찾지 못하면 페이지의 마지막 커밋으로 대체한다고 한다. 얕은 복제본과 잘못되었거나 사라진 커밋을 구분하고 각각의 종료 코드와 결과 표시를 정한다.
- **needs the person's decision:** 위키가 없는 프로젝트의 종료 코드가 빠져 있다. **0과 ‘위키 없음’ 표시** 또는 2와 ‘비교 불가’ 표시 중 선택해야 한다. 성공 기준 5에 맞춰 **2를 권장**한다.
- **fix in the plan:** “끝난 기능”, “기능 이름이 페이지에 있음”, “페이지가 없는 종류”의 판정 기준과 대상 폴더를 정한다. 현재 기준으로는 구현자마다 다른 결과가 나오며 검증도 어렵다.
- **fix in the plan:** 링크 검사에서 공백·URL 인코딩, 쿼리 문자열, 이미지 링크, 심볼릭 링크의 처리와 Git이 무시하는 폴더의 판정 방식을 명시한다.

### 새 출발 관점

- **needs the person's decision:** AI의 문서 대조까지 이번 기능에 포함할지, 결정적 검사만 먼저 제공할지 선택한다. **링크·코드 변경 검사부터 출시**하고 의미 충돌과 누락 주제는 별도 기능으로 검증하기를 권장한다. AI 결과의 품질을 자동 테스트만으로 보장하기 어렵다.

### 구조·운영 관점

- **needs the person's decision:** `check:docs`를 모든 PR의 필수 관문으로 바꿀지, 기존 프로젝트에 먼저 선택적으로 적용할지 정한다. 기존 링크 오류가 배포 직후 PR을 막을 수 있으므로 **선택 적용 후 정리된 프로젝트부터 필수화**를 권장한다.
- **fix in the plan:** 검사 대상과 결과 순서, 대량 파일·커밋에서의 성능 기대치, 비교 불가 시 출력·종료 코드의 계약을 정한다. 별도 로그·알림은 현재 수동 실행 범위에서는 필요하지 않다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance 기준만 사용했다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 빠지는 기준과 다시 나오는 기준이 부딪힘 (bugs-1) | accepted | "견준 커밋 뒤에 바뀐 코드가 없으면"을 적음 |
| 잘린 기록과 찾을 수 없는 커밋을 나누기 (bugs-1) | accepted | 잘린 기록은 2, 온전한데 조상이 아닌 커밋은 알리고 0 |
| 위키가 없을 때의 종료 코드 (bugs-1, security-2) | accepted | 2: 보지 못한 것임 |
| 끝난 기능, 이름, 종류의 판정 기준 (bugs-1, security-2) | accepted | intent의 Q5에 적고 이름 경계로 비교 |
| 링크의 공백, 인코딩, 쿼리, 그림, 심볼릭 링크 (bugs-1, security-2) | accepted | intent의 Q2와 broken-links에 적음 |
| check:docs를 선택 적용부터 (bugs-1) | rejected | 의견 셋이 막기를 권했고, 위키가 생긴 지 나흘이라 쌓인 링크가 거의 없음. 사람이 볼 것으로 적음 |
| 결과 순서, 대량 파일과 커밋의 성능 (bugs-1) | accepted | 순서는 paths 먼저. 바뀐 파일 이름을 커밋 범위로 한 번 읽고 견줌 |
| squash 머지 뒤 견준 커밋이 사라짐 (security-2) | accepted | 기준 브랜치와 갈라진 커밋을 적음 |
| 지워지거나 옮겨진 코드 (security-2) | accepted | may-be-stale에 더함 |
| 페이지의 글이 git 인자가 됨 (security-2) | accepted | 16진수만 받고 경로는 넘기지 않음 |
| 점검 절의 안전 규칙 (security-2) | accepted | check-by-words에 더함 |
| "서로 다른 내용"이 성공 기준에 없음 (security-2) | accepted | 성공 기준 2로 넣고 어긋난 위키로 한 번 돌림 |
| 견준 줄 뒤에 페이지가 또 바뀔 때 (security-2) | accepted | compared-mark에 더함 |
| 업데이트 미리보기에 끊어진 링크 (security-2) | rejected | CHANGELOG.md로 충분함. 위 이유와 같음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| AI의 대조는 빼고 셀 수 있는 검사만 먼저 냄 | keep | 승인된 기획의 첫째가 "서로 다른 내용"임. 스킬의 한 절이라 비용이 작음 |

