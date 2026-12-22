# entry-through-link 진행 기록

T-056: 링크가 든 경로로 불러도 스크립트가 실행되게 하기.

- 2026-12-23 task: T-056
- 2026-12-23 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-23 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-056과 T-048 기록으로 말할 수 있음 (by 자율 작업)
- 2026-12-23 발견: 시작 화면에서 참고하라고 한 `~/pmaster-runner/t055-t056.patch`가 이 컴퓨터에 없음(폴더째 없음, 이름으로 찾아도 없음). 보지 못하고 새로 만듦
- 2026-12-23 decision: 여섯 곳의 진입점 판정을 나머지 열세 곳과 같은 한 줄(양쪽 `realpathSync`)로 바꿈 — 의견 셋 일치, 새 파일이 없고 되돌리기 쉬우며 `import.meta.main`은 낮은 Node에서 같은 문제가 남음 (by 자율 작업)
- 2026-12-23 decision: 테스트가 진입점을 스스로 찾아 모두 보고, 실제 경로에서 아무 말도 하지 않는 파일이 있으면 실패함 — 의견 셋 일치, 이름 목록은 새 진입점을 놓치고 둘 다 조용한 것은 증거가 아님 (by 자율 작업)
- 2026-12-23 decision: 빈칸·한글 폴더에서 `scripts/pmx-auto`가 말없이 끝나는 것도 이번에 고치고 완료 기준으로 넣음 — 의견 셋 일치, 같은 줄로 풀림 (by 자율 작업)
- 2026-12-23 review: plan 1 reviewer, 8 findings (6 fixed in the plan, 2 alternatives kept as is)
- 2026-12-23 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-23 approved: acceptance (bug, 3 items) by 자율 작업
