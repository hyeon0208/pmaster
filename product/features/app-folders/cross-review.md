## Review (plan) 2026-12-26 23:20 app-folders

Reviewers: 3 (size large, range default, risky: 검사와 테스트 수 비교(`scripts/lib/verify/`, `scripts/lib/audit/`)를 고쳐 머지 판정에 영향을 줌)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, structure | senior developer (backend or frontend, by the files changed) | Codex subscription (codex) |  |
| fresh-2 | fresh, security | chief architect | Claude sub-agent |  |
| goal-3 | goal, tests | senior product manager (PM) | Claude sub-agent |  |

### Opinions

#### bugs-1: Codex subscription (codex)

**중요한 누락과 충돌이 있습니다.** 특히 기본 검사 적용 범위와 연결 시 승인 방식은 구현 전에 정해야 합니다.

**계획에서 수정**

- **변경된 앱 판별 기준을 명시하세요.** `app-checks`는 바뀐 앱만 검사하면서 백엔드만 바뀌어도 웹의 `check:api`를 실행합니다. 이것이 의도된 교차 검사임을 밝히고, 웹이 없거나 여러 개일 때의 동작도 정해야 합니다. `"."`과 중첩 앱의 파일 귀속도 경로 구분자 기준으로 정의하세요.
- **`checks`의 범위를 명확히 하세요.** 앱별 `package.json` 명령을 `checks`로 제안하면서, `checks`가 있으면 전체 기본 검사를 대체합니다. 일부 앱의 명령만 발견된 경우 나머지 앱의 검사가 빠지지 않도록 합성 규칙과 테스트를 추가하세요.
- **경로 검증을 보강하세요.** `..`와 절대 경로 외에 정규화 후 중복되는 경로, 내부 `..`, 심볼릭 링크의 저장소 밖 이동, 검사 이름으로 쓸 수 없는 경로를 다뤄야 합니다. 중첩 경로와 `"."`의 검사 이름도 정해야 충돌 없이 검증할 수 있습니다.
- **기존 프로젝트 호환성을 실제 결과로 검증하세요.** 업데이트 계획과 목록 출력뿐 아니라 업데이트 전후 검사 명령·대상·CI 설정이 같은지, 화면 전용·서버 전용·기존 연결 프로젝트에서도 확인해야 합니다.
- **목록 변경 시 테스트 비교 기준을 구체화하세요.** 변경 전 설정과 파일을 어느 기준으로 읽는지, 삭제·이동·중첩 앱의 중복 집계를 어떻게 처리하는지 정하고 사례를 추가하세요.
- **연결 발견의 경계를 정하세요.** “위치와 상관없이 모두”를 검증하려면 의존성·빌드 산출물 제외, 중첩 앱, 미지원 스택 식별, Spring Boot 검사 제안 기준이 필요합니다. 알 수 없는 스택을 어떻게 발견할지도 명시하세요.

**사람의 결정 필요**

- **자동 승인:** `--yes`로 저장하면서 불확실한 항목은 묻는 기준이 충돌합니다. 선택지는 불확실성이 있으면 중단하거나 기본값으로 진행하는 것입니다. **중단을 권장합니다.**
- **승인되지 않은 구조 결정:** `apps`와 `stack` 동시 사용 금지, 디자인 위치, 기존 프로젝트 자동 변경 여부는 아직 확인 전입니다. 각각 제안된 `apps`만 사용·최상위 `design/`·기존 설정 유지안을 권장합니다.

사용한 에이전트·플러그인·스킬: 없음. 참고 자료: 제공된 intent와 acceptance만 검토했습니다.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 바뀐 앱 판별과 check:api의 대상, 중첩 경로 (bugs-1) | accepted | 폴더 단위로 가장 깊은 앱, check:api가 있는 화면 앱마다 |
| checks가 일부 앱만 덮을 때 (bugs-1, fresh-2, goal-3) | accepted | 매번 검사 없는 앱으로 알림. 실패로 하면 테스트 없는 앱을 연결할 수 없음 |
| 경로 검증과 셸 명령 (bugs-1, fresh-2) | accepted | 쓸 수 있는 글자를 정하고 밖으로 가는 링크를 거절 |
| 이미 있는 프로젝트의 호환을 검사와 CI로 확인 (bugs-1, goal-3) | accepted | 맨 위와 apps/web 사례를 app-connected에 넣고, 폴더 없음 실패는 apps에만 적용 |
| 테스트 수 비교의 전제가 틀림, audit-run이 빠짐 (fresh-2, goal-3) | accepted | 직접 확인함: 테스트 수는 이미 모든 폴더, audit의 화면 테스트만 frontend/. 목록과 상관없이 보게 함 |
| 목록에서 앱을 빼면 실패 (fresh-2) | partly | 알림으로 함. 설정은 사람이 승인해야 바뀌는 보호 파일이고, 앱을 일부러 빼는 길도 있어야 함 |
| 깊은 폴더의 red 확인 (fresh-2) | accepted | T-153을 먼저 끝낼 작업으로 둠 |
| web/.env.local (fresh-2) | accepted | app-new에 넣음 |
| 디자인 자리를 읽는 코드 (goal-3) | accepted | app-readers에 넣음 |
| projects.yml과 dev-up (goal-3) | accepted | 기획과 app-readers에 넣음 |
| PR의 경계와 기능 폴더 나누기 (goal-3) | accepted | 셋으로 나눔 |
| 등록되지 않은 스택이면 실패 (goal-3) | partly | 검사 없는 앱과 같은 규칙 하나로 알림 |
| 불확실하면 --yes 중단 (bugs-1) | accepted | 지금의 pmx-adopt 절차가 답을 받기 전에는 넘어가지 않음. 기획에 적음 |
| 설정 모양, 디자인 자리 (모두) | question | 사람에게 물음. apps만 추천. 디자인은 사용자의 말을 듣고 화면 앱 안의 design/으로 추천을 바꿈. 2026-12-27에 사람이 맨 위 `design/`으로 정함(검토 뒤에 바뀐 것) |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 연결은 별도 작업으로 뒤에 (fresh-2) | change now | 세 번째 차례로 두고 풀스택과 모바일은 기다리지 않게 함. 사용자가 처음부터 물은 일이라 빼지는 않음 |
| stack에 위치만 추가 (fresh-2) | keep | 앱이 셋이면 적을 칸이 없음. ADR 0045에서 이미 고름 |

