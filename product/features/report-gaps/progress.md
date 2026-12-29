# report-gaps 진행 기록

T-080: 아침 보고서만 보고 무엇이 실패했는지 알기.

- 2026-12-29 task: T-080
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 인터뷰 생략: 누가·왜·성공 기준을 TASKS.md T-080과 T-054, T-088의 기록으로 말할 수 있음 (by 자율 작업)
- 2026-12-29 decision: CI에서 실패한 테스트 이름은 CI 증거를 받아 읽고, 받지 못하면 GitHub 검사의 이름과 링크만 싣음 — 의견 셋 일치, 로그의 글에서 찾으면 모양이 바뀔 때 틀림 (by 자율 작업)
- 2026-12-29 decision: 최종 점검의 audit 실패는 언제나 미완성으로 적고 그것만으로 고치는 작업을 만들지 않음 — 의견 셋 일치, 사람이 일부러 지운 확인을 AI가 되살리지 않게 함 (by 자율 작업)
- 2026-12-29 decision: 멈춘 실행의 시작한 작업은 하나씩, 시작하지 않은 작업은 한 항목에 모아 싣고 실패 개수에는 넣지 않음 — 의견 셋 일치 (by 자율 작업)
- 2026-12-29 decision: 되돌리기 안내는 보고서 맨 끝에 한 번 두고 이슈가 잘려도 남김 — 사람이 적은 작업의 글이 "보고서 끝에 한 번만"이고, 의견 둘이 걱정한 잘림은 안내를 따로 붙여 막음 (by 자율 작업)
- 2026-12-29 review: plan 2 reviewers, 16 findings (14 fixed in the plan, 1 rejected, 1 kept as planned)
- 2026-12-29 approved: intent and acceptance (7 items) by 자율 작업
- 2026-12-29 red: 일곱 항목의 명령이 모두 고치기 전 코드에서 실패(동작을 보는 단언에서, `noteCi`와 `ciFailure`를 부르는 세 테스트는 함수가 아직 없어서)
- 2026-12-29 구현 → 기준 7개 통과 (human interventions: 0, none)
- 2026-12-29 fix: 손상된 `run.json`에서 온 보류에 CI 실패 칸이 `null`이면 보고서를 만들다 멈추던 것. 이미 있던 테스트 `resume-judged-values`가 잡음
- 2026-12-29 테스트 고침: `auto-check-logs.test.mjs`의 `stopped-task-told` 하나는 "뒤에 통과한 작업은 문제 칸에 없음"을 보았는데, 이제 끝나지 않은 작업은 모두 나오므로 "실패한 검사로는 나오지 않고 끝나지 않은 작업으로 나옴"을 봄. 단언 수는 줄지 않음
- 2026-12-29 verify: 완료 기준 7개, 보고서와 실행기를 부르는 테스트 파일 46개, `npm run check:docs`, `npm run check:config` 통과 (human interventions: 0, none)
- 2026-12-29 코드 검토는 실행기가 함
- 2026-12-29 self-correct: nothing due
- 2026-12-29 확인 못 함: 실제 GitHub의 CI 증거를 받아 이름을 읽는 것과 실제 밤샘 실행의 이슈. 가짜 `gh`와 `claude`로만 봄
- 2026-12-29 확인 못 함: 영어와 중국어 글은 원어민이 읽지 않음. 리눅스에서는 돌리지 않음
- 2026-12-29 확인 못 함: `scripts/verify`와 전체 테스트는 PR의 CI가 돌림
