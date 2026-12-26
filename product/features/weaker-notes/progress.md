# weaker-notes 진행 기록

T-159: 느슨해진 점 세 가지를 변경 기록에 적기. 자율 작업 20261226-141331의 최종 점검(FINAL-FIX)이 빠진 것을 찾아 이어서 함.

- 2026-12-27 task: T-159
- 2026-12-27 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-27 size: small — 테스트와 문서를 빼면 바뀌는 파일이 없고 되돌리기 쉬움
- 2026-12-27 읽은 문서: docs/wiki/architecture/의 pmx-update·pmx-update-safety, docs/adr/0033, product/PRODUCT.md, docs/experts/planner.md, pmx-run·verify 스킬
- 2026-12-27 앞의 시도(PR #170, 브랜치 `auto/20261226-141331/T-159`)가 보류된 까닭: 완료 기준을 더한 첫 커밋의 테스트가 실패하며 실제 변경 기록을 모두 출력했고, 그 안의 `gitleaks not found` 인용을 verify가 도구 문제로 읽어 INCONCLUSIVE. 그 브랜치의 첫 커밋은 자율 작업이 고쳐 쓸 수 없음
- 2026-12-27 decision: 앞의 브랜치는 그대로 두고 최신 main에서 난 이 브랜치에 새로 올림. `acceptance.json`은 앞의 것과 글자까지 같고, 테스트는 앞의 브랜치에서 이미 고친 것(항목 대신 개수만 보임)을 첫 커밋부터 씀 — 최종 점검이 T-159를 넣으라고 했고, 완료 기준은 느슨해지지 않음 (by 자율 작업)
- 2026-12-27 decision: 테스트의 가짜 릴리스는 실제 변경 기록에서 `Unreleased`만 지우지 않고 통째로 자기 것을 씀 — 릴리스 때 제목이 바뀌어도 테스트가 그대로임 (by 자율 작업)
- 2026-12-27 decision: 기존 T-144 항목은 두고 `WEAKER` 세 줄을 `Unreleased` 맨 위에 따로 적음 — v2.1.0과 같은 모양이고, 미리보기는 줄마다 하나씩 보임 (by 자율 작업)
- 2026-12-27 approved: intent and acceptance (2 items) by 자율 작업
- 2026-12-27 approved: acceptance (bug, 2 items) by 자율 작업
- 2026-12-27 red: 새 테스트 2개가 실패함(가짜 릴리스에 실제 변경 기록의 항목 213개, 미리보기에 세 줄이 없음). 두 출력 모두 verify의 `isToolError`가 도구 문제로 읽지 않음
- 2026-12-27 구현: 가짜 릴리스가 자기 변경 기록을 쓰고, `Unreleased`에 `WEAKER` 세 줄을 적음. 완료 기준 2개와 `pmx-update-helpers.mjs`를 쓰는 테스트 파일 18개의 테스트 92개 통과 (human interventions: 0, none)
- 2026-12-27 남긴 것: 인용한 도구 오류를 도구 문제로 읽는 verify의 문제는 T-193으로 적음(앞의 브랜치에서는 T-191이었으나 그 번호는 main에서 다른 작업이 씀)
- 2026-12-27 self-correct: nothing due
