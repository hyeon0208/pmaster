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
