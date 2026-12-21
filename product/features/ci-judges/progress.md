# ci-judges 진행 기록

- 2026-12-21 task: T-050
- 2026-12-21 reviewers: 1 (by hyeonjun, 앞선 요청과 같게)
- 2026-12-21 approved: intent and acceptance (4 items) by hyeonjun — "네 이대로 진행해줘" (판정 AI를 빼고 CI가 main의 검사로도 판정, 검토자가 고친 코드를 다시 봄)
- 2026-12-21 review plan(bugs-1): 치명 5, 그 밖 6 모두 반영 — ① 필수 검사로 등록하지 않음(정당한 검사 변경이 막힘) ② CI는 모든 검사를 기다림 ③ land --ci가 CLEAR를 요구 ④ adopt의 두 작업 모두 Java 버전 ⑤ 바뀐 하위 프로젝트도 main 스크립트로 ⑥ main·dev가 아닌 base는 실패, 도구는 병합 커밋의 첫 부모에서, audit-run 먼저 ⑦ package.json 명령의 한계를 intent에 ⑧ 완료·문서·self-correct 뒤 다시 보기 ⑨ CI 실패도 실수 기록 ⑩ AGENTS.md
