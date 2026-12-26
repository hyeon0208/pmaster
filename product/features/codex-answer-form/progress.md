# codex-answer-form progress

- 2026-12-26 task: T-170
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: 작지 않음 — 고치는 파일은 적지만 어느 검토를 셀지 정하는 코드(`scripts/lib/auto/review.mjs`)라 기획 검토와 decide를 함
- 2026-12-26 확인: `--output-schema`는 Codex 0.41.0부터 있고(0.40.0에는 없음), `--ignore-user-config`는 0.125.0에, `--strict-config`는 0.135.0에 있음(0.130.0에는 없음). openai/codex의 태그별 `codex-rs/exec/src/cli.rs`에서 봄
- 2026-12-26 확인: `codex exec`는 형식을 엄격 모드로 보냄(openai/codex의 `core/src/session/turn.rs`). 엄격 모드의 규칙은 OpenAI의 Structured Outputs 문서에서 봄
- 2026-12-26 확인: 지금까지의 실행 12개의 검토 기록 111개에 외부 모델이 답한 것이 하나도 없음. 형식 때문에 자리를 잃은 기록도 없어 줄었는지 견줄 수 없음
- 2026-12-26 알림: T-111은 사람의 허락 전에 실제 `codex`를 어떤 명령으로도 부르지 말라고 하는데, 그 줄을 읽기 전에 `codex --version`, `codex exec --help`, `codex login status`를 한 번씩 돌림. 모델을 부르거나 코드를 보내는 명령은 아님. 그 뒤로는 부르지 않음
- 2026-12-26 decision: Codex용 엄격한 형식을 `REVIEW_SCHEMA`에서 만들고, 이 형식으로 물은 답에서만 선택 칸의 `null`을 뺌 — T-160의 완료 기준은 다른 답의 `line: null`을 세지 않음. 의견 셋이 모두 같음 (by 자율 작업)
- 2026-12-26 decision: 옵션을 모르거나 형식을 거절당한 Codex를 다시 부르지 않음 — 옛 버전은 `--strict-config`에서 이미 실패하고, 다시 부르면 코드가 두 번 나감. 의견 셋이 모두 같음 (by 자율 작업)
- 2026-12-26 decision: 실패한 까닭을 `error:` 줄에서 적음 — 의견 둘과 기획 검토가 마지막 줄로는 까닭을 알 수 없다고 함 (by 자율 작업)
- 2026-12-26 decision: 실제 Codex로 확인하기 전에 켬 — Claude가 자리를 맡아 머지는 안전하고, 확인은 사람의 허락이 필요한 T-111에 있음 (by 자율 작업)
- 2026-12-26 review: plan 1 reviewers, 7 findings (7 fixed)
- 2026-12-26 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-26 red: `test: codex-answer-form acceptance criteria` — 새 테스트 7개 가운데 5개가 구현 전 코드에서 실패(완료 기준 4개 모두). 통과한 2개는 지금 동작을 지키는 것(`scripts/review`는 형식을 넘기지 않음, HTTP 모델은 그대로). 지금은 실패 까닭에 되풀이된 지시문의 줄이 들어가는 것도 봄
