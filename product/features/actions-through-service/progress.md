# actions-through-service progress

T-152: Next.js의 액션이 서비스와 권한 확인을 건너뛰고 데이터베이스를 쓰지 못하게 검사하기.

- 2026-12-29 task: T-152
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 risky: 권한 확인을 건너뛰지 못하게 하는 검사 규칙
- 2026-12-29 인터뷰 생략: 누가·왜·성공 기준을 T-152와 T-150의 검토 기록으로 말할 수 있음 (by 자율 작업)
- 2026-12-29 decision: `server/db`는 레포지토리와 `server/auth`, `server/db` 자신만 가져옴 — 액션만 막으면 다른 파일을 거치는 길이 남고, 서비스도 열면 레포지토리 없이 질의해도 통과함. 의견 셋이 같음 (by 자율 작업)
- 2026-12-29 decision: `server/auth`와 `server/db` 안에서도 액션과 서비스는 `server/db`를 가져오지 못함 — 폴더를 옮겨 피하지 못하게 함 (by 자율 작업)
- 2026-12-29 decision: 타입만 가져오는 것도 막음 — 지금의 다른 규칙과 같음. 의견 셋이 같음 (by 자율 작업)
- 2026-12-29 decision: 액션도 `route.ts`처럼 `server`에서 서비스, 다른 액션, `server/auth`만 가져옴 — 둘 다 밖에서 부를 수 있음. 작업 줄보다 넓지만 참고 문서와 같아짐. 의견 셋이 같음 (by 자율 작업)
- 2026-12-29 review: plan 2 reviewers, 10 findings (9 fixed)
- 2026-12-29 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-29 red: 기준 3개가 모두 뜻한 까닭으로 실패함(규칙이 없어 통과하거나 다른 글이 나옴, 문서에 규칙이 없음)
- 2026-12-29 구현 → 기준 3개 통과 (human interventions: 0, none)
- 2026-12-29 verify: Next.js 틀의 lint와 테스트 49개, `stack-structure`(새 틀의 `next build` 포함), `nextjs-adopt`, `stack-neutral-guidance`, `app-new-project`, `check:docs`, `check:config` 통과. 실제 틀의 설정으로 액션이 `server/integrations`를 가져오면 실패하는 것도 봄 (human interventions: 0, none)
- 2026-12-29 self-correct: nothing due
- 2026-12-29 확인 못 함: 실제 데이터베이스와 인증 라이브러리를 넣은 앱으로는 돌리지 않음(틀에 아직 없음). 테스트는 같은 자리의 빈 파일로 봄
- 2026-12-29 확인 못 함: 전체 테스트는 PR의 CI가 돌림
- 2026-12-29 실행기 1회차 검토: 치명적 1건, 중요 1건. 둘 다 맞아서 고침
- 2026-12-29 fix: `server/db` 안의 파일은 이름이 `-service`, `-actions`, `-repository`로 끝나도 데이터베이스로 봄. 파일 이름으로 허용하는 규칙마다 뒤에 `server/db` 금지를 둠. 같은 겹침이 있던 `app`과 `components`도 함께 고침
- 2026-12-29 verify: 테스트를 먼저 넣어 17개가 실패하는 것을 본 뒤 고침 (human interventions: 0, none)
