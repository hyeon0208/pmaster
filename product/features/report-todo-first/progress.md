# report-todo-first 진행 기록

T-254: 자율 작업 보고서 맨 위에 사람이 하실 일을 둠.

- 2026-12-31 task: T-254 (feature)
- 2026-12-31 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-31 size: small — 코드는 `report.mjs`, `text.mjs`, `prompts.mjs` 세 파일이고 150줄 안쪽이며, 이미 기록된 것을 보이는 차례와 글만 바꿈. 데이터, 권한, 머지 판정, 검사는 그대로임
- 2026-12-31 decision: 차례는 하실 일, AI가 정한 것, 최종 점검, 작업 표, 문제, 작업별 내역, 작은 지적, 되돌리기 — 이슈는 60,000자에서 뒤부터 잘리므로 사람이 꼭 볼 것을 앞에 둠 (by 자율 작업)
- 2026-12-31 decision: 할 일이 5개를 넘으면 네 줄과 나머지 개수 한 줄 — 5줄을 지키면서 빠진 것을 말없이 숨기지 않음 (by 자율 작업)
- 2026-12-31 decision: 리더가 막혔다고 한 작업만 "그대로 다시 맡기면 똑같이 막힌다"고 적고, 4시간 초과처럼 다른 이유의 보류는 이유와 다시 맡기는 말을 함께 보임 — 다시 하면 될 수 있고 리더가 적은 까닭이 없음 (by 자율 작업)
- 2026-12-31 decision: 확인 못 함은 하실 일에 넣지 않고 개수만 보임 — 대부분 실제 환경에서 보지 못했다는 기록이라, 넣으면 정말 할 일이 묻힘 (by 자율 작업)
- 2026-12-31 approved: intent and acceptance (5 items) by 자율 작업
- 2026-12-31 decision: 리더의 막힌 까닭은 하실 일에 한 번만 싣고, 다섯 줄에 들지 못하면 문제 칸에 실음 — main의 승인된 기준 `blocked-report`(까닭은 한 번)를 지킴 (by 자율 작업)
- 2026-12-31 구현 → 기준 5개 통과 (human interventions: 0, none)
- 2026-12-31 테스트 고침: `auto.test.mjs`와 `auto-merged-early.test.mjs`의 단언 셋이 옛 제목("다음에 할 일", 작업마다의 "확인 못 함")을 찾아서 접힌 칸의 새 제목으로 바꿈. 단언 수는 줄지 않음
- 2026-12-31 테스트 고침: `auto-guard.test.mjs`의 하나와 `auto-resume-record.test.mjs`의 둘은 리더의 까닭을 문제 칸에서 찾아서, 하실 일에서 찾게 함. 그 완료 기준들은 자리를 정하지 않음
- 2026-12-31 wiki: docs/wiki/architecture/autonomous-sessions.md, docs/wiki/features/autonomous-work.md
- 2026-12-31 확인 못 함: 실제 밤샘 실행의 이슈와 GitHub 화면에서 접힌 모습. 지난 실행의 기록과 가짜 `gh`로만 봄
- 2026-12-31 확인 못 함: 이슈 #229와 #256의 원문(이 세션에는 GitHub 로그인이 없음), 영어와 중국어 글의 원어민 확인
- 2026-12-31 self-correct: nothing due
