## Review (plan) 2026-12-24 13:25 readable-code

Reviewers: 1 (size small, range default)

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
| 용어 충돌을 승인 뒤에 물음 (bugs-1) | accepted | 초안 전에 용어집을 읽고 승인 전에 물음 |
| 자율 작업에는 확인할 사람이 없음 (bugs-1) | accepted | 자율 작업은 용어집을 고치지 않음 |
| 바깥 모델은 용어집을 못 봄 (bugs-1) | accepted, 다르게 풂 | 늘 Claude가 맡는 첫 자리에 이름 확인을 둠. 자료를 더 보내지 않음 |
| 연결한 프로젝트의 기존 이름 (bugs-1) | accepted | 새로 짓는 이름에만 적용 |
| 용어집이 없는 경우 (bugs-1) | accepted | 규칙과 지시에 "있으면" |
| 병렬 작업에서 용어집이 빠짐 (bugs-1) | accepted | 나눈 작업에서는 먼저 합칠 조각이 용어를 옮김. 다른 조각은 자기 기획서의 용어 절을 봄 |
| 빠진 파일 (bugs-1) | accepted | TASKS.md의 files와 다른 스킬의 용어 기준도 고침 |
| 지침 글만 보는 테스트 (bugs-1) | accepted | PR에 AI가 실제로 따르는지는 확인하지 못한다고 적음 |
| 다른 자리의 용어집 (bugs-1) | 추천 ⓐ | 승인 때 사람에게 보임 |
| `handle`의 범위 (bugs-1) | 추천 ⓐ | 승인 때 사람에게 보임 |

## Review (code) 2026-12-24 14:13 readable-code

Reviewers: 2 (size normal, range default, risky: scripts/lib/review/lineup.mjs)

### Leader decision

| Point (seat) | Decision | Reason |
|---|---|---|
| 나누거나 병렬로 열면 용어가 그 작업에 실리지 않음 (bugs, structure) | fixed | `pmx-run` 2a가 작업 브랜치에서 옮김. 조각마다 용어 표를 두고 첫 조각만 옮김 |
| 용어 테스트가 틀린 지침을 통과시킴 (structure) | fixed | 순서와 문장을 함께 확인. 지침 글을 보는 테스트라는 한계는 남음 |
| 이름 규칙 테스트가 느슨함 (structure) | fixed | 예외와 폴더, 클래스, 메서드 규칙을 문장으로 확인 |
| 링크이거나 ignore된 용어집이면 연결 거부 (bugs) | 그대로 둠 | `PRODUCT.md`와 같은 규칙. 이유를 알리고 아무것도 쓰지 않음 |
| 추적 안 된 용어집은 알리지 않음 (bugs) | fixed | 추적 안 된 파일, `.mdx`, `용어집.md`, `术语表.md`도 찾음 |
| 알림이 경로를 그대로 찍음 (bugs) | fixed | 따옴표로 감싸 제어 문자가 나오지 않음 |
| 출처 설명이 틀려짐 (bugs, structure) | fixed | 두 파일의 설명을 고침 |
| `git ls-files`를 다시 씀 (bugs) | 해당 없음 | 이제 추적 안 된 파일도 찾으므로 `tracked()`와 다름 |
| 어느 표인지 없음, 우선순위 없음 (structure) | fixed | `product/GLOSSARY.md`를 적고, 기획서의 용어가 먼저라고 적음 |
| 자율 작업에서 용어가 부딪힐 때 (structure) | fixed | 용어집의 이름을 따르고 새 용어는 progress.md에 적음 |
| 두 기능을 병렬로 하면 용어집에서 충돌할 수 있음 (bugs, 재검토) | 다음 작업에서 | 병합 안내가 TASKS.md만 말함. 막지 않음 |

두 자리 모두 재검토에서 CLEAR.
## Review (plan) 2026-12-29 10:17 readable-code

Reviewers: 1 (size normal, range default from the autonomous run's start screen)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

Not used (every seat is Claude's): Codex subscription

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 대화로 만들 때(`pmx-start`) 구조를 묻지 않음 (bugs-1) | fixed | 기준에 넣고 스킬을 고침 |
| `support/`가 피하는 자리가 됨 (bugs-1) | fixed | 폴더 모양만 자유롭고 네 역할은 잡음. 맨 위의 `support/`만 |
| 역할별의 위반 목록에 맨 위 파일과 모르는 폴더가 없음 (bugs-1) | fixed | 기준과 예시 파일에 넣음 |
| 옮길 폴더를 늘 알 수는 없음 (bugs-1) | fixed | 네 역할이 아니면 둘 수 있는 폴더를 모두 보여 줌 |
| 무엇으로 자리를 정하는지 모호함 (bugs-1) | fixed | 시작 클래스의 폴더에서 센 경로. 다른 `package`도 잡고, 기본 패키지가 `com.acme.service`인 경우를 시험 |
| 낱말을 바꾸면 `openapi`, `application.yml`이 깨짐 (bugs-1) | fixed | 경로, 정확한 package, 정확한 문장만 바꿈. 원본에 정확히 한 번 없으면 실패 |
| 마지막 단계가 컴파일 오류로도 실패함 (bugs-1) | fixed | 폴더 검사의 글이 출력에 있는지 봄. 만든 프로젝트 하나를 다시 씀 |
| 설정값 검증 (bugs-1) | fixed | 모르는 값과 Spring Boot가 아닌 앱을 거절하는 단계를 넣음 |
| 연결용 답 파일의 구조 거절, 서버 없는 경우 (bugs-1) | fixed | 두 단계를 넣음 |
| `apps` 형식 변경의 기록과 예제 (bugs-1) | fixed | ADR을 쓰고, 예제의 검사 사본은 그대로 두는 이유를 progress.md에 적음 |
| "세 벌"의 해석 (bugs-1) | fixed | 의견 셋을 다시 받음(`questions-review.md`). 구조를 설명하는 지침만 통째로 따로 쓰고 공통 규칙은 한 벌 |
## Review (plan) 2026-12-29 12:20 readable-code

Reviewers: 2 (size normal, range default from the autonomous run's start screen, risky: scripts/lib/apps.mjs)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| security-2 | security, goal, tests | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

### 버그 관점

- **계획에서 수정:** `hexagonal-core-checked`는 올바른 코드에 “Java 표준” 전체를 허용하지만 intent는 `java.time`, `java.util`, `java.math`만 허용한다. 허용 범위를 일치시키고 허용·거부 예를 각각 적어야 한다.
- **계획에서 수정:** `structure-chosen`은 아직 없는 `hexagonal` 값을 거절하지만, `hexagonal-project`는 그 값을 선택해야 한다. 기준을 T-103과 T-104로 명시적으로 분리하고, T-104에서 기존 거절 기준을 갱신한다고 적어야 한다.
- **계획에서 수정:** 용어 충돌을 승인 전에 묻도록 했지만, 기존 용어를 유지하거나 변경하기로 결정한 뒤 용어집을 어떻게 갱신할지 불명확하다. 중복 행 방지와 선택별 결과를 명시해야 한다.
- **사람의 결정 필요:** 연결 프로젝트의 다른 위치에 용어집이 있으면 새 파일을 만드는 방식은 두 기준이 충돌할 수 있다. 선택지는 ① 기존 파일을 기준으로 사용 ② 내용을 확인해 새 파일로 이전 ③ 빈 파일을 만들고 충돌을 알림이다. **②를 추천**한다. 현재 계획대로라면 적어도 새 파일이 실제로 생성되는지도 검증해야 한다.

### 새 출발 관점

- **사람의 결정 필요:** 세 구조와 각각의 생성·검사 체계가 처음부터 필요한지 재검토할 만하다. 대안은 ① 현재 구조와 이름·용어집만 제공 ② 역할별까지 제공하고 핵심·연결 분리는 수요 확인 후 추가 ③ 세 구조 모두 제공이다. **②를 추천**한다. 유지할 생성물과 검사 조합을 줄이면서 작은 프로젝트의 선택지는 확보한다.

### 구조·운영 관점

- **계획에서 수정:** 여러 Spring 서버에 서로 다른 구조를 지원하지 않으면서 설정은 앱별이다. 서로 다른 값이 들어온 경우 생성·설정 검사에서 거절한다는 기준을 추가해야 한다.
- **계획에서 수정:** 정확한 원문 치환 실패는 생성 중단을 뜻한다. 어느 파일의 어떤 치환이 실패했는지와 복구 방법을 출력하고, 생성 결과가 일부만 남을 때의 처리도 정해야 한다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance.json만 검토했다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| "Java 표준" 전체와 허용 목록이 다름 (bugs-1) | fixed | 기준에 허용하는 package를 적음 |
| 기존 기준이 `hexagonal`을 거절함 (bugs-1, security-2) | fixed | 기준의 글은 "아직 없는 구조"라 그대로 맞음. 테스트는 `modules`의 거절로 바꾸고 결정 절에 적음 |
| 용어집 갱신 순서, 다른 자리의 용어집 (bugs-1) | rejected | T-102에서 승인되고 main에 있음 |
| 서버 여럿의 서로 다른 구조 (bugs-1) | rejected | 지원하지 않는다고 T-103에서 정함. 새 프로젝트는 서버가 하나 |
| 치환 실패의 글과 남는 파일 (bugs-1) | 이미 됨 | 파일을 쓰기 전에 계획을 모두 만들고, 실패하면 파일과 문장, 고칠 곳을 말함 |
| `adapter/in`의 JPA·JDBC, `support`를 거치는 길 (security-2) | fixed | 둘 다 잡음 |
| 낡은 객체로 덮어쓰기, 없는 것의 수정 (security-2) | fixed | 지침에 적고, 없는 것의 수정은 실패하는지 시험 |
| 도메인 객체가 그대로 응답이 됨 (security-2) | fixed | 지침에 적음 |
| Java 파일은 검사 밖 (security-2) | rejected | 틀과 지침이 Kotlin만 씀. 모든 구조의 검사가 같고 한계로 적음 |
| 토큰은 포트 뒤에서 (security-2) | fixed | 지침에 적음 |
| 반대되는 공통 문장 (security-2) | fixed | 기준에 넣음 |
| adapter 아래의 폴더 이름 (security-2) | fixed | 자유라고 적음 |
| 다른 기능의 포트 (security-2) | fixed, ⓐ | 의견 셋이 모두 ⓐ(`questions-hexagonal-review.md`). `adapter/out`이 쓰는 것도 막음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->

| Alternative | Choice | Reason |
|---|---|---|
| 핵심과 연결 분리는 수요를 본 뒤에 (bugs-1) | keep | 세 구조는 사용자 결정(2026-12-23) |

