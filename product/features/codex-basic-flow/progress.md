# codex-basic-flow 진행 기록

Codex CLI로 열어도 pmaster의 기획, 구현, 검증, 리뷰가 같은 검사로 돌게 한다.

- 2026-12-30 task: T-069 (feature)
- 2026-12-30 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-30 risky: guard를 부르는 새 길을 만들고, 사람의 답과 AI를 가르는 곳을 고침
- 2026-12-30 decision: 사람에게 물어야 하는 보호 파일 수정은 Codex에서 막고 패치를 사람에게 부탁함 — Codex는 hook의 "ask"를 실패로 보고 명령을 실행함 (by 자율 작업)
- 2026-12-30 decision: 문서 읽기는 Codex의 대화 기록에서 셸 출력을 지금 파일과 견주어 판정하고, 기록을 읽지 못할 때만 알리고 통과 — Claude Code에서와 같은 규칙 (by 자율 작업)
- 2026-12-30 decision: Claude에게 보내도 되는지는 사람이 자기 터미널에서 scripts/pmx-config reviewer로 답함. 기본은 보내지 않음 — Codex에는 사람의 답을 받는 hook이 없고 AI가 스스로 켜면 안 됨 (by 자율 작업)
- 2026-12-30 decision: 신뢰하지 않은 hook은 막을 수 없는 한계로 적고, 흔적이 없으면 verify와 land가 거절함 — Codex가 말없이 건너뜀. git hook과 CI가 뒤를 받침 (by 자율 작업)
- 2026-12-30 decision: .codex/와 .agents/의 pmaster 스킬은 보호 표가 아니라 guard의 따로 둔 규칙으로 막음 — 표에 넣으면 .github/CODEOWNERS를 바꿔야 하고 그것은 사람이 함 (by 자율 작업)
- 2026-12-30 decision: 글자를 더 보낼 수 있는 셸(tty)은 Codex에서 막음 — 그 글자는 hook을 거치지 않고, tty 없이 연 셸에는 보낼 수 없음을 확인함 (by 자율 작업)
- 2026-12-30 review: plan 2 reviewers, 21 findings (19 fixed)
- 2026-12-30 approved: intent and acceptance (8 items) by 자율 작업
- 2026-12-30 red: scripts/test/codex-flow.test.mjs의 테스트 30개(항목 8개)가 모두 실패함. .codex/hooks.json, scripts/lib/codex/, pmx-config reviewer가 아직 없음
