## Review (plan) 2026-12-16 13:19 adopt-root-package

Reviewers: 3 (size normal, range 3 from --reviewers)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, structure | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, security | chief architect | Claude sub-agent |  |
| goal-3 | goal, tests | senior product manager (PM) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| package.json 명령이 보호되지 않아 verify 검사를 지우거나 바꿀 수 있음 (fresh-2) | 반영 | verify가 node scripts/check-*.mjs를 직접 실행(verify-root-checks-direct) |
| ajv 버전 고정·registry 확인 (fresh-2), 이동한 ajv가 버전 변경으로 잡힘·lockfileVersion (bugs-1), 기존 ajv 버전 (goal-3) | 해소 | ajv 제거로 npm·lock 처리가 없어짐 |
| 이름 목록 출처 하나, 양방향 테스트 (세 명 모두) | 반영 | guard.mjs 배열 하나, adopted-scripts-unprotected |
| 기존 pmaster 프로젝트의 보호 축소 (bugs-1), pmaster 안 새 스크립트 보호 빔 (fresh-2) | 사람 결정 → 연결한 앱만 | adopted 표시가 있을 때만 완화 |
| 루트 Next 앱의 frontend 판정 (bugs-1) | 일부 반영 | CI frontend/ 줄 제거(root-app-ci), 자동 제안은 다음 작업 |
| 테스트 0개로 통과 (goal-3) | 반영 | verify 명령이 tap '# pass' 1 이상 확인 |
| 거부 문구 단정, 바이트 비교 (goal-3) | 반영 | adopt-keeps-root-package가 바이트 비교 |
| 실제 npm 확인 항목 (bugs-1, goal-3) | 해소 | npm 호출 없음 |
| 되돌리기 범위, 들여쓰기·CRLF (bugs-1) | 해소 | 앱 package.json을 쓰지 않음 |
| CI 루트 npm ci가 앱 lifecycle 스크립트 실행 (fresh-2) | 기록 | 앱 checks를 돌리려면 어차피 필요. 지금 pmx-init 프로젝트도 같음 |
| answers에 더한 키 기록 (bugs-1) | 버림 | 앱 파일에 더하는 것이 없어짐 |
| CODEOWNERS가 이미 있으면 note (bugs-1) | 기존 동작 | adopt가 이미 note를 냄 |
| check-private·eval-skills 보호 (goal-3) | 반영 | pmaster 안은 지금처럼 전부 잠금 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| ajv 제거(의존성 없는 검사기) | change now | 사용자 선택. 앱 package.json을 안 건드리고 구현이 작아짐 |
| pmaster 안은 전부 잠금, 연결 앱만 완화 | change now | 사용자 선택 |

