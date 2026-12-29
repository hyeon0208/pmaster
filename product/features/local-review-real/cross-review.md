## Review (plan) 2026-12-29 18:19 local-review-real

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/review/change.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### bugs

- **계획에서 수정:** 변경 내용을 모두 싣는다는 `review-sees-change` 설명은 40만 자 제한과 바이너리 제외 기준에 모순됩니다. “가능한 내용은 싣고, 제외·절단된 파일은 알린다”로 고치고, 제한 경계에서 일부만 실린 파일도 명시하세요.
- **계획에서 수정:** 마지막 커밋과 작업 폴더의 차이에서 삭제, 스테이징된 추가 수정, 이름 변경, 추적되지 않은 파일을 어떻게 취급하는지 빠졌습니다. 경고 대상과 각 경우의 검증 기준을 명시하세요.
- **사람의 결정 필요:** 일부만 받은 저장소에서 누락 객체를 받지 못하면 어떻게 할지 정해야 합니다. 검사 실패로 종료하거나 검사를 생략할 수 있습니다. **실패 종료를 권장**합니다. 가져오기 실패와 오프라인 상황도 검증해야 합니다.

### fresh

- **사람의 결정 필요:** 임시 저장소 방식은 세 검사 모드와 worktree, 얕은 복제까지 옮겨야 합니다. 대안은 스테이징 내용과 대상 커밋의 실제 객체를 직접 검사하는 것입니다. 기존 도구가 이를 지원하는지 확인한 뒤 복잡도가 더 낮은 쪽을 선택하되, **현재 근거로는 임시 저장소 방식을 권장**합니다.

### structure

- **계획에서 수정:** 개인 설정과 환경 변수의 영향을 배제하면서 누락 객체를 가져와야 하므로, 인증·원격 설정에 필요한 값의 전달 범위와 실패 시 진단 방법을 정해야 합니다. 임시 저장소 정리와 민감한 값이 오류 출력에 노출되지 않는 기준도 추가하세요.
- **계획에서 수정:** 잘린 파일과 제외 파일의 이름이 외부 모델, Claude, 리더 각각에 전달되는지 기준이 분산돼 있습니다. 수신 대상별로 무엇을 알리는지 명시하고 검증하세요.

사용: 독립 리뷰만 수행했습니다. 에이전트·플러그인·스킬은 사용하지 않았으며, 제공된 계획과 인수 기준만 참고했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| "모두 들어간다"가 자르기·바이너리와 모순 (bugs-1) | 고침 | 설명을 "git 상태와 상관없이"로 바꾸고 못 실은 파일은 이름으로 알림 |
| 커밋과 작업 폴더가 다른 여러 경우 (bugs-1), 되돌린 작업 폴더는 "검토할 것 없음" (security-2) | 고침 | `commit-differs-told`에 고침·스테이징·되돌림·지움과 오류로 끝나는 경우를 더함 |
| 빠진 객체를 받지 못할 때 (bugs-1) | 고침 | 의견 셋도 실패를 권함. 기준에 넣음 |
| 받아 올 때의 로그인과 오류 글 (bugs-1) | 고침 | 받는 것은 사람의 저장소에서 평소처럼 하고, git의 말 대신 할 일을 적음 |
| 누구에게 무엇을 알리나 (bugs-1) | 고침 | 결정표에 받는 쪽마다 적음 |
| 프로젝트의 gitleaks 규칙이 빠질 수 있음 (security-2) | 고침 | 검사하는 폴더는 그대로라 빠지지 않지만 기준에 넣어 시험함 |
| 커밋하지 않은 규칙 파일과 환경 변수 (security-2) | 고침 | 다르면 이름을 알리고(`questions-2.md` Q6), 환경 변수는 쓰지 않음 |
| NUL 바이트가 섞인 파일 (security-2) | 그대로 | `questions-2.md` Q5 |
| 원격 브랜치 예외, 로컬 상태의 뜻, 임시 폴더 정리 (security-2) | 고침 | 기준에 적음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 스테이징 내용과 커밋의 객체를 직접 gitleaks에 넘김 | 그대로 감 | 커밋마다의 자리(파일, 커밋 번호)를 잃어 `.gitleaksignore`의 지문이 듣지 않고, 이력 가운데서 지운 비밀 값을 찾는 일을 다시 만들어야 함 |

