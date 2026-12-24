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

