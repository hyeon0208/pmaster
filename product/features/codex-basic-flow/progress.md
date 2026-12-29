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
- 2026-12-30 decision: 자리의 이름은 Codex에서만 "Codex sub-agent"로 바꾸고 코드 안의 종류(`claude`)는 그대로 둠 — 자율 작업과 배정 규칙이 같은 값을 씀 (by 자율 작업)
- 2026-12-30 decision: .codex/hooks.json은 자율 작업의 리더도 바꿀 수 없게 함(.claude/settings.json과 같음) — 자기 검사를 끌 수 있는 파일임. 이 작업의 파일을 다 쓴 뒤에 넣음 (by 자율 작업)
- 2026-12-30 decision: 진짜 Codex를 부르는 시험은 테스트 묶음에 넣지 않고 손으로 돌려 기록함 — CI에 codex가 없고 버전마다 달라짐 (by 자율 작업)
- 2026-12-30 build: 완료 기준 8개의 테스트 30개 통과. 진짜 codex-cli 0.163.0(macOS, 가짜 모델 서버, 이 저장소의 복사본)에서 보호 파일과 읽지 않은 문서로 막힘, 문서를 읽은 뒤 수정됨, 흔적이 남음, 신뢰하지 않은 hook이면 verify가 거절하는 까닭이 나옴을 봄
- 2026-12-30 확인 못 함: 실제 모델을 쓰는 Codex 세션과 /hooks 화면에서 hook을 신뢰하는 것
- 2026-12-30 확인 못 함: 로그인된 진짜 Claude를 부르는 리뷰. claude의 옵션과 `claude auth status`의 출력은 공식 문서로만 봄
- 2026-12-30 확인 못 함: Console(API 요금)로 로그인한 Claude가 `authMethod`를 무엇으로 적는지. `claude.ai`로 적으면 API 요금으로 불릴 수 있음
- 2026-12-30 확인 못 함: Linux와 Windows의 Codex, 데스크톱 앱과 IDE 확장, 0.163.0이 아닌 버전
- 2026-12-30 wiki: docs/wiki/architecture/codex-sessions.md, docs/wiki/architecture/guard-commands.md, docs/wiki/architecture/protected-approval.md, docs/wiki/architecture/status-and-resume.md, docs/wiki/architecture/pmx-update.md, docs/wiki/architecture/pmx-update-safety.md, docs/wiki/architecture/autonomous-review.md, docs/wiki/policy/autonomous-merge.md, docs/wiki/decisions/guard.md, docs/adr/0067-codex-runs-the-same-checks.md
