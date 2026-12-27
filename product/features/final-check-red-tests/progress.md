# final-check-red-tests 진행 기록

T-215: 자율 작업 20261227-112738의 최종 점검에서 나온 문제(FINAL-FIX). T-213 뒤로 테스트 셋이 실패함.

- 2026-12-28 task: T-215
- 2026-12-28 reviewers: default (by 자율 작업, 시작 화면에서 승인)
- 2026-12-28 review: plan 2 reviewers, 10 findings (8 fixed)
- 2026-12-28 decision: `AGENTS.md`의 예문은 영어로 바꾸고 스킬은 그대로 둠 — 의견 셋이 같음. 설치 테스트에 예외를 두지 않고, 맡기는 말을 알아보는 것은 hook의 낱말이라 달라지지 않음 (by 자율 작업)
- 2026-12-28 decision: `transcript-lines.mjs`는 위험한 작업 — 의견 셋이 같음. 사람이 자율 작업을 맡겼는지를 이 파일이 주는 줄로 판정하고, 그것을 쓰는 `words.mjs`도 이미 위험함. `docs-guard.mjs`는 보통 그대로 (by 자율 작업)
- 2026-12-28 approved: acceptance (bug, 3 items) by 자율 작업
- 2026-12-28 red: 세 기준의 테스트 4개가 모두 실패함(한글 예문 셋, 위험하지 않음 하나)
- 2026-12-28 구현: `AGENTS.md`의 예문을 영어로, `lineup.mjs`의 `DECIDES`에 `transcript-lines` 추가, 주석과 위키 두 쪽의 위험한 작업 설명을 맞춤
- 2026-12-28 verify: 세 기준과 바뀐 것의 테스트 파일 여섯(82개), `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-28 확인 못 함: 실제 대화에서 영어 예문만 보고도 한국어로 맡긴 말에 AI가 맡기기 절을 읽는지
- 2026-12-28 self-correct: nothing due
