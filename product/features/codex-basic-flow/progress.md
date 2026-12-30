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
- 2026-12-30 review: code round 1, 16 findings (critical 5, major 5, minor 6), 모두 고침. 아래는 고치며 정한 것
- 2026-12-30 decision: 모델이 스크립트에서 부른 셸 명령은 스크립트의 글에서 폴더를 읽고, 값 그대로 적지 않았으면 막음 — hook 입력과 기록 어디에도 폴더가 없음. 앞의 구현은 이 꼴의 셸 명령을 모두 막았음 (by 자율 작업)
- 2026-12-30 decision: 검사를 따로 띄워 Codex의 제한보다 먼저 끊고 막음 — 제때 판정하지 못한 호출은 막는다는 기준을 지키려면 pmaster가 먼저 끝내야 함 (by 자율 작업)
- 2026-12-30 decision: 흔적은 도구 앞의 hook만, 부를 때마다 새로 남김 — Codex는 hook마다 따로 신뢰하므로 다른 hook이 돌아도 검사가 켜졌다는 뜻이 아님 (by 자율 작업)
- 2026-12-30 decision: .codex/와 .agents/의 pmaster 스킬을 보호 표의 행으로 옮김(앞의 결정을 바꿈). 자율 작업의 리더에게는 .codex/ 전체를 막음 — Claude Code에서 묻고, 업데이트 미리보기가 ⚠로 세고, 새 프로젝트의 CODEOWNERS에 들어감. 이 저장소의 CODEOWNERS 두 줄은 사람이 함(T-253) (by 자율 작업)
- 2026-12-30 decision: T-066보다 먼저 함 — 사람이 이 작업을 맡겼고, T-066은 AGENTS.md와 pmx-run의 글을 줄이는 일이라 여기에 필요한 것이 없음. 여기서 더한 줄은 T-066이 함께 줄임 (by 자율 작업)
- 2026-12-30 build: 완료 기준의 테스트를 41개로 늘려 통과. 진짜 codex-cli 0.163.0(macOS, 가짜 모델 서버)에서 스크립트에서 부르는 모델(gpt-6.1-sol)로 셸, 폴더, 막기, 문서 읽은 뒤의 수정, 흔적, 끝나지 않는 검사가 명령을 막는 것을 봄
- 2026-12-30 확인 못 함: 실제 모델을 쓰는 Codex 세션(모델이 스스로 적은 스크립트가 얼마나 막히는지)과 /hooks 화면에서 hook을 신뢰하는 것
- 2026-12-30 확인 못 함: 로그인된 진짜 Claude를 부르는 리뷰. claude의 옵션과 `claude auth status`의 출력은 공식 문서로만 봄
- 2026-12-30 확인 못 함: Console(API 요금)로 로그인한 Claude가 `authMethod`를 무엇으로 적는지. `claude.ai`로 적으면 API 요금으로 불릴 수 있음
- 2026-12-30 확인 못 함: Linux와 Windows의 Codex, 데스크톱 앱과 IDE 확장, 0.163.0이 아닌 버전
- 2026-12-30 wiki: docs/wiki/architecture/codex-sessions.md, docs/wiki/architecture/guard-commands.md, docs/wiki/architecture/protected-approval.md, docs/wiki/architecture/status-and-resume.md, docs/wiki/architecture/pmx-update.md, docs/wiki/architecture/pmx-update-safety.md, docs/wiki/architecture/autonomous-review.md, docs/wiki/policy/autonomous-merge.md, docs/wiki/decisions/guard.md, docs/adr/0067-codex-runs-the-same-checks.md
