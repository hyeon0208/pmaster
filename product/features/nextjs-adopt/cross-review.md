## Review (plan) 2026-12-24 15:23 nextjs-adopt

Reviewers: 1 (size normal, range 1 from --reviewers)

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
| 지침이 작아져 `areas`로 아끼는 것이 작업마다 약 1KB. 늘 모두 읽는 더 작은 방법 (bugs-1) | 사람에게 물음 | 크기를 재서 맞음을 확인(574, 543, 543바이트). `areas`는 상위 기획에서 승인됐고 T-108도 쓰므로 혼자 빼지 않음. 추천: 더 작은 방법. hyeonjun이 더 작은 방법으로 정함(2026-12-24). 아래에서 `areas`, 경로 목록, 설정 병합에 닿는 고침은 그래서 함께 빠짐 |
| Spring `backend/`와 Next.js `frontend/`를 함께 쓰면 Kotlin 파일도 Next.js 문서를 읽게 됨 (bugs-1) | 받음 | `backend/`는 지금 규칙 그대로로 하고 기준에 넣음 |
| `getServerSideProps`, `next/headers`, `'use cache'`가 서버 표시에 없음 (bugs-1) | 받음 | 공식 문서로 확인. 화면에 섞인 서버 코드로 나누고 두 목록에 모두 적음. `getStaticProps`도 넣음 |
| 아직 없는 Server Action 파일이 `screen`이 되어 보안 기준을 빠뜨림 (bugs-1) | 받음 | 화면 경로의 새 파일은 `both` |
| 연결한 앱에는 서버 지침이 가지 않음 (bugs-1) | 받음 | adopt가 참고 문서를 복사하지 않는 것을 코드로 확인. T-002의 `Server` 절에 규칙과 출처를 옮기게 함 |
| 루트 `package.json`이 없는 모노레포에서 CI가 `frontend/`로 들어감 (bugs-1) | 받음 | 견본으로 계획을 만들어 그 줄이 남는 것을 봄. 찾은 앱 폴더로 바꿈 |
| `frontend/`에 React + Vite가 있을 때 "고르지 않음"이 퇴보가 될 수 있음 (bugs-1) | 받음 | `react-vite`를 그대로 두고 알림만 |
| 설정 병합이 지운 `server`를 되살림, 이미 최신이면 켤 수 없음 (bugs-1) | 받음 | 설정을 따르게 하고 기준에 넣음. 기다려야 하는 것은 문서에 적음 |
| "데이터베이스를 직접 읽는다"는 답을 적을 곳이 없음 (bugs-1) | 받음 | 그 경로를 두 목록에 모두 적음 |

## Review (code) 2026-12-24 18:08 nextjs-adopt

Reviewers: 1 (size normal, range 1 from --reviewers)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests, screen | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 1. 답을 안 고친 프로젝트의 CI도 업데이트 때 바뀜 (bugs-1) | 받음 | 시험으로 재현함. `frontend/`가 있으면 설치 줄은 지금 그대로 하나. 설치되지 않는 앱은 알림으로 폴더와 더할 줄을 말함 |
| 2. `src/`의 서버 코드를 놓침 (bugs-1) | 받음 | 시험으로 재현함. 무시된 `src/app`, `src/pages`에서는 경로 파일만 세지 않고 `'use server'` 같은 표시는 봄 |
| 3. Spring이 아닌 `backend/`가 있어도 `backend: "nextjs"` (bugs-1) | 일부 받음 | 서버 코드가 있으면 `nextjs`라는 것은 승인된 기준(nxa-find)이라 그대로 둠. 어긋나던 알림을 "둘 가운데 어느 것을 `be-feat`가 맡는가"를 묻는 말로 바꿈. 답을 받기 전에는 연결하지 않음 |
| 4. 루트 `package.json`이 workspaces가 아니면 앱이 설치되지 않음 (bugs-1) | 일부 받음 | 설치 줄을 바꾸는 것은 승인된 범위(루트에 `package.json`이 없는 모노레포) 밖이고 1과 같은 문제가 생김. 앱에 자기 lock이 있으면 알림으로 말하고, 틀린 주석을 고침 |
| 5. 고른 앱이 기록되지 않음 (bugs-1) | 받음 | `pmx-adopt`가 `PLAN.md`의 프론트엔드 줄에 폴더를 적게 함 |
| 6. 캐시 규칙이 출처와 다름 (bugs-1) | 받음 | Context7로 확인함(getting-started/caching). 승인된 더 엄격한 규칙임을 밝히고, 공식 방법을 따르는 기존 앱은 그대로 둬도 된다고 적음 |
| 7. 새 세션 안내에 참고 문서가 빠짐 (bugs-1) | 이 작업에서는 고치지 않음 | 코드로 확인함(`scripts/lib/session.mjs`). 승인된 보호 파일 5개 밖이라 보고서와 PR 글에 따로 할 일로 적음. `be-feat`가 읽을 곳을 스스로 말하므로 막히지는 않음 |
| 8. 같은 파일을 여러 번 읽음 (bugs-1) | 받음 | 앱 찾기(`nextApps`)와 서버 코드 검사(`hasServerCode`)를 나눔. 소스는 답 초안을 만들 때만 읽음 |

