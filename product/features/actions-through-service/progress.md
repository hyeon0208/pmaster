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
