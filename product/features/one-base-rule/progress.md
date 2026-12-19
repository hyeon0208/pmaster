# one-base-rule 진행 기록

T-027: 비교 기준(base) 규칙을 status와 verify에서 하나로, guard가 origin 추적 ref 옮기기를 막게. (③ 테스트가 PMX_AUTO_*를 물려받는 문제는 T-011에서 끝남)

- 2026-12-19 task: T-027
- 2026-12-19 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-19 review: plan 1 reviewers, 7 findings (6 fixed)
- 2026-12-19 decision: status가 verify의 resolveBase를 씀(T-014 규칙 그대로) — T-014의 결정과 테스트를 뒤집지 않고 로컬에서 합친 것을 맞게 봄 (by 자율 작업)
- 2026-12-19 decision: 기준 ref는 전체 이름(refs/heads/, refs/remotes/origin/)으로 읽음 — origin/main이라는 태그·브랜치가 추적 ref를 가림을 확인 (by 자율 작업)
- 2026-12-19 decision: guard는 update-ref만이 아니라 확인한 길을 함께 막음 — 하나만 막으면 같은 일을 다른 명령으로 그대로 함 (by 자율 작업)
- 2026-12-19 decision: 로컬 main·dev를 옮기는 길은 막지 않음 — 평소 쓰는 명령과 겹치고 작업 줄이 이미 있는 길로 적음 (by 자율 작업)
- 2026-12-19 decision: 갈라졌을 때만 status의 "이미 합쳐졌나"가 양쪽 TASKS.md를 봄 — 지금 맞게 보이는 squash 머지를 깨지 않음 (by 자율 작업)
- 2026-12-19 decision: 자율 작업 실행기의 짧은 이름 origin/main과 review·cross-review·session의 로컬 기준은 T-037로 — 이 작업 줄 밖이고 머지 관문은 자기 검토가 필요 (by 자율 작업)
- 2026-12-19 approved: acceptance (bug, 5 items) by 자율 작업
- 2026-12-19 red: 0536406 `test: one-base-rule acceptance criteria` — 다섯 기준 모두 실패(GITHUB_BASE_REF 있음·없음 둘 다), 회귀 테스트 둘(뒤처짐, 갈라짐)은 통과
- 2026-12-19 fix: status가 resolveBase를 씀, 기준 ref는 전체 이름, guard의 movesTracking. 관련 테스트 101개 통과, 일부러 망가뜨린 네 가지(짧은 이름, 갈라짐 무시, 늘 origin 먼저, 대소문자 구분)를 모두 테스트가 잡음
- 2026-12-19 성능: 단계 계산 47 ms → 약 95 ms(매 입력 한 번, 15회 평균). 문서가 적은 약 0.1초 안이라 그대로 둠
