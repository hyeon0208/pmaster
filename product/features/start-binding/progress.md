# start-binding 진행 기록

T-032: [시작] 승인을 사람이 본 검토자 범위·작업 목록에 묶기.

- 2026-12-19 task: T-032
- 2026-12-19 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-19 원인: hook(onAnswer)이 질문의 첫 줄과 답만 보고 승인에는 `pending.json`의 내용을 적음. 사람이 본 글과 견주는 곳이 없음
- 2026-12-19 작은 기능: 시작 답을 받는 한 곳과 그 글만 바뀌고 새 API·표·라이브러리·되돌리기 어려운 결정 없음 (버그 순서로 진행)
- 2026-12-19 review: plan 1 reviewers, 8 findings (6 fixed)
- 2026-12-19 decision: 준비된 화면의 모든 줄을 견주고 준비 줄만 한 줄 안에서 덧붙임을 허락 — 들어 있는지만 보면 모순된 줄을 놓침, 의견 셋 일치 (by 자율 작업)
- 2026-12-19 decision: 작업의 이유를 시작 화면에 보임 — 리더에게 지시로 전해지는 글을 사람이 봐야 함, 의견 셋 일치 (by 자율 작업)
- 2026-12-19 decision: 선택지 설명과 준비 줄의 내용은 견주지 않고 한계로 적음 — 승인 기록에 들어가지 않고 정확한 줄이 같은 화면에 있음 (by 자율 작업)
- 2026-12-19 decision: 어긋나면 시작하지 않고 창에 바로 알리며 준비 기록은 남김, 화면이 없는 준비 기록은 prepare부터 다시 — 사람이 시작된 줄 알고 자는 일을 막음 (by 자율 작업)
- 2026-12-19 approved: acceptance (bug, 4 items) by 자율 작업
- 2026-12-19 red: 69542bd `test: start-binding acceptance criteria` — 네 항목 모두 실패(첫 줄과 답만 맞으면 승인됨, 이유가 화면에 없음)
- 2026-12-19 fix: prepare가 화면 글을 pending.json에 함께 저장하고 hook이 모든 줄을 견줌. 작업의 이유를 화면에 보임. 시작을 골랐는데 시작하지 않으면 창에도 알림. auto-language의 start-question은 보내는 질문만 prepare 출력으로 바꿈(기대 값 그대로)
- 2026-12-19 fix: 38476be 준비된 화면을 두 질문으로 나눠 물으면 승인되던 것을 막음(질문을 이어 붙이지 않고 수를 셈). 사례를 tasks-bound 테스트에 더했고 고치기 전 hook에서 실패하는 것을 확인
- 2026-12-19 verify: 커밋 38476be에서 관문 형식 `scripts/verify --all --base origin/main` → VERIFIED (11 checks, 124 acceptance items, red 4개 통과, tests 648 -> 652, 증거 .pmaster/evidence/start-binding/20261219-132847-650-c5f9), `scripts/audit-run . --base origin/main` → PASS. 뒤의 커밋은 기록(TASKS.md, 이 파일)뿐 (human interventions: 0, none)
- 2026-12-19 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-19 self-correct: 이 작업에서 나온 실패 기록 없음. `scripts/mistakes due`에 남은 것은 앞 작업들의 것이라 T-029가 처리함
- 2026-12-19 확인 못 함: 실제 Claude Code 창에서 모델이 이유 줄이 더해진 시작 화면을 그대로 옮기는지(한 줄이라도 다르면 시작하지 않고 알림). 이 변경 전의 실제 기록에서는 질문 글 전체가 hook에 오고 준비 줄이 늘 한 줄이었음
- 2026-12-19 확인 못 함: 시작하지 않았다는 안내(PostToolUse의 systemMessage)가 실제 창에 보이는지
- 2026-12-19 확인 못 함: 새 en·zh 문구를 원어민이 읽어 보지 않음
