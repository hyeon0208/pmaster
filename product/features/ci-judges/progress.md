# ci-judges 진행 기록

- 2026-12-21 task: T-050
- 2026-12-21 reviewers: 1 (by hyeonjun, 앞선 요청과 같게)
- 2026-12-21 approved: intent and acceptance (4 items) by hyeonjun — "네 이대로 진행해줘" (판정 AI를 빼고 CI가 main의 검사로도 판정, 검토자가 고친 코드를 다시 봄)
- 2026-12-21 review plan(bugs-1): 치명 5, 그 밖 6 모두 반영 — ① 필수 검사로 등록하지 않음(정당한 검사 변경이 막힘) ② CI는 모든 검사를 기다림 ③ land --ci가 CLEAR를 요구 ④ adopt의 두 작업 모두 Java 버전 ⑤ 바뀐 하위 프로젝트도 main 스크립트로 ⑥ main·dev가 아닌 base는 실패, 도구는 병합 커밋의 첫 부모에서, audit-run 먼저 ⑦ package.json 명령의 한계를 intent에 ⑧ 완료·문서·self-correct 뒤 다시 보기 ⑨ CI 실패도 실수 기록 ⑩ AGENTS.md
- 2026-12-22 red: a42a32d `test: ci-judges acceptance criteria` — 네 기준 모두 구현 없이 실패
- 2026-12-22 review: code 1 reviewers, 7 findings (7 fixed) — ① [치명] 한 브랜치에서 기능 둘을 끝내면 서로의 기록을 무효로 함 → 키에서 모든 progress.md를 뺌 ② [치명] feature 없는 작업은 기록 없이 PR이 열림 → 거절 ③ CI 실패로 되돌린 작업이 다시 보기로 보임 → 구현 ④ 하위 프로젝트의 TASKS.md만 지우면 검사에서 빠짐 → 실패 ⑤ package.json 명령이 부르는 스크립트의 한계를 주석과 ADR에 ⑥ 지적이 없어도 CLEAR를 적음 ⑦ pmx-correct도 다시 보기 뒤 land --ci
- 2026-12-22 decision: 사람이 테스트에서 나온 진짜 알림(영어·중국어 "could not start")을 받음 — 자율 작업 테스트가 실행기를 실제로 돌려서. `PMX_AUTO_HOME`(테스트용 상태 폴더)이 있으면 알리지 않게 함. T-049의 결함이라 여기서 함께 고침
- 2026-12-22 다시 보기(같은 검토자): 7건 모두 고쳐짐, CLEAR. 고치면서 생긴 안내 글 오류 1건(In Progress로 돌아온 작업에 로컬 VERIFIED가 있으면 judge 에이전트를 안내)도 고치고 테스트를 더함
- 2026-12-22 self-correct: nothing due
- 2026-12-22 re-review: CLEAR (content:03fa5c999189)
