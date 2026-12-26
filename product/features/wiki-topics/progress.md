# wiki-topics 진행 기록

T-142: pmaster 위키 ② 남은 주제 문서와 `docs/project/`의 기록.

- 2026-12-26 task: T-142
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 decision: `pmx-update.md`는 흐름, 안전장치, 서명 열쇠의 세 쪽으로, 나머지 원본은 한 쪽씩 — `guard.mjs`를 고칠 때 상관없는 것을 읽지 않게, 의견 셋 일치 (by 자율 작업)
- 2026-12-26 decision: `install.mjs`와 `adopt.mjs`도 안전장치 쪽을 읽게 둠 — 보호 파일과 `CODEOWNERS`를 다루고, 덜 읽게 하면 검사가 잡지 못함(위험 의견) (by 자율 작업)
- 2026-12-26 decision: 기능 목록은 `features/`에 "만들 때의 기록"으로, 시험 결과는 `architecture/`에 버전과 날짜를 밝혀 둠 — 옛 모습을 지금 동작으로 읽지 않게, 의견 셋 일치 (by 자율 작업)
- 2026-12-26 decision: `docs/topics/README.md`는 남김 — 업데이트가 문서 검사를 켰는지 이 파일로 판단함, 빼는 일은 T-141, 의견 셋 일치 (by 자율 작업)
- 2026-12-26 review: plan 1 reviewers, 8 findings (7 fixed)
- 2026-12-26 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-26 compare: 7a929c8 원본 다섯의 모든 줄을 만들지 않은 검토자가 7쪽과 대조, missing 0. 원본에서 빠진 것은 없었고, 새로 더한 설명 가운데 틀린 것 3개를 고치고 두 번 다시 읽음. 원본은 그 뒤에 지움
- 2026-12-26 확인 못 함: 원본에 적힌 동작이 지금 코드와 모두 맞는지(범위 밖, 옮기기만 함)
- 2026-12-26 확인 못 함: 전체 테스트와 scripts/verify(실행기와 CI가 함)
- 2026-12-26 원본 다섯을 위키 7쪽으로 옮기고 지움, 가리키던 문서와 주석을 고침 → 완료 기준 4개 실패 → 완료 기준 4개와 관련 테스트 162개 통과(scripts/verify는 돌리지 않음) (human interventions: 0, none)
- 2026-12-26 main(T-086, 36af8c9)에 맞춰 다시 놓음: main이 `status-and-resume.md`에 더한 한 문장을 위키 페이지로 옮기고, main의 그 원본과 페이지를 줄마다 스크립트로 견줌 → 완료 기준 4개 통과(scripts/verify는 돌리지 않음) (human interventions: 0, none)
