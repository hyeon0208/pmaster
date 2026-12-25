## Review (plan) 2026-12-25 01:54 stack-structure

Reviewers: 1 (size normal, range 1 from --reviewers)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

Not used (more models than seats): Codex subscription

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 1. `server-only`는 `'use client'` 화면만 막음 (bugs-1) | 받음 | 임시 사본에서 다시 봄: `'use client'`가 없는 화면이 서비스를 가져오면 빌드가 통과함. 성공 기준 3과 `sst-server-only`를 고치고, 나머지는 검사 1이 막는다고 적음 |
| 2. 정해지지 않은 폴더로 검사를 돌아감 (bugs-1) | 받음 | 재현함. `no-unknown-files`와 `no-unknown-dependencies`를 켜면 잡힘. 기준에 넣고 AI가 정한 것에 적음 |
| 3. `sst-update` 3단계가 v2.0.0 프로젝트에서 거짓 (bugs-1) | 받음 | v2.0.0의 문서를 읽어 확인함. 자리는 `shared` 문서에만 있음. v2.0.0으로 만든 프로젝트로 시험하고 React + Vite도 봄 |
| 4. 구현 전 실패 확인이 패키지가 없어서 난 실패를 구분하지 못함 (bugs-1) | 받음 | `red.mjs`에서 확인함. 이 작업은 실패한 까닭을 기록에 남김. 고치는 것은 범위 밖이라 승인 요청에 다음 작업 후보로 적음 |
| 5. 설치 화면의 디자인 안내가 잘림 (bugs-1) | 받음 | 언어마다 재어 봄. Next.js 그림은 영어에서 6줄까지. 기준을 모든 안내로 넓힘 |
| 6. `'use server'`의 자리를 검사하지 않음 (bugs-1) | 받음 | 검사 한 줄로 되는 것을 확인함. 기준에 넣고 AI가 정한 것에 적음 |
| 7. 다른 작업과의 순서가 없음 (bugs-1) | 받음 | 결정에 순서를 적고 `files`를 고침. T-108의 줄은 다른 작업의 것이라 고치지 않고 사람에게 알림 |
| 8. 보호 파일 절차가 없음 (bugs-1) | 받음 | guard의 판정 함수로 확인함: 옛 견본을 옮기거나 지우는 것은 AI가 할 수 없음. 목록과 명령은 승인 요청에 적음 |
| 9. `server` 문서의 예시가 다른 자리를 씀, `nxa-guide`가 `features` 문서를 읽음 (bugs-1) | 받음 | 예시를 새 자리로 바꾸기로 함. 승인된 기준의 낱말이 바뀌므로 사람에게 승인을 받음 |
| 10. 우리 화면이 다시 읽을 때의 `route.ts` (bugs-1) | 사람에게 물음 | 구조의 규칙이 바뀌는 것이라 혼자 정하지 않음. 추천은 검토자와 같음 |
| 11. 검사 2를 같은 기능의 서비스로 좁힘 (bugs-1) | 사람에게 물음 | 사람이 고른 문장보다 좁음. 추천은 좁히기 |
| 다른 길: React + Vite의 이름 변경을 뺌 (bugs-1) | 그대로 둠 | 사람이 범위에 넣음. 이름뿐이라 작음 |

## Review (code) 2026-12-25 11:34 stack-structure

Reviewers: 1 (size large, range 1 from --reviewers)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests, screen | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

Not used (more models than seats): Codex subscription

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 1. 정상 import가 막힘: `public`의 그림, `instrumentation.node`, `sentry.server.config` (bugs-1) | 받음 | 시험으로 재현함. 그림과 JSON 같은 파일은 어디서나, `src` 바로 아래 파일은 서로와 `*.config` 파일을 가져올 수 있게 함 |
| 2. 하위 폴더의 레포지토리가 검사를 피함 (bugs-1) | 받음 | 재현함. 폴더 깊이와 상관없이 파일 이름 끝으로 봄 |
| 3. `.js`, `.jsx`가 구조 검사를 받지 않음 (bugs-1) | 받음 | 재현함. 같은 규칙을 JavaScript 파일에도 씀 |
| 4. 우리 관례가 `server` 문서에 있음 (bugs-1) | 받음 | 두 문단에서 우리 폴더와 파일 이름을 뺌(첫 문서에 이미 있음). 시험이 코드 블록을 뺀 본문 전체를 봄 |
| 5. 실패 글에 대상이 빠짐 (bugs-1) | 받음 | 가져온 파일과 가져오는 파일의 이름을 말함 |
| 6. 액션 예시가 이어지지 않고 `null`에서 멈춤 (bugs-1) | 받음 | `placeOrder`와 `parseNewOrder`를 예시에 넣고 `unknown`을 받게 함. 예시를 임시 사본에서 빌드함 |
| 7. 표에 `src/test`가 없음 (bugs-1) | 받음 | 틀의 `AGENTS.md`와 첫 문서에 더함. 시험 도우미는 구조 검사에서 뺌 |
| 다시 읽기: `lib`, `schemas`가 `server` 안의 JSON을 가져올 수 있음 (bugs-1) | 받음 | 1번을 고치다 생긴 틈. 시험으로 재현하고 막음 |
| 다시 읽기: `scss`, `sass`가 막힘 (bugs-1) | 받음 | 목록에 더함 |
| 다시 읽기: 시험 파일을 가져와 검사를 돌아감 (bugs-1) | 받음 | 재현함. 시험 파일을 가져오는 것을 막음 |
| 옮긴 뒤 새 검토자: `server` 문서가 액션을 유일한 길처럼 적음 (bugs-2) | 받음 | 연결한 앱에도 가는 문장이라, 액션과 Route Handler 둘 다 된다고 고침. 기본값은 첫 문서에만 둠 |
| 옮긴 뒤 새 검토자: `TASKS.md`에 옛 목차 자리 (bugs-2) | 받음 | `docs/wiki/index.md`로 고침 |
| 옮긴 뒤 새 검토자: 액션이 `server/db`를 바로 가져올 수 있음 (bugs-2) | 뒤로 미룸 | 맞는 지적이지만 승인된 기준에 없는 새 검사. T-152로 등록 |
