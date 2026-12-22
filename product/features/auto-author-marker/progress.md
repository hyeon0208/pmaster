# auto-author-marker 진행 기록

T-038: 자율 작업의 기록 표시를 프로젝트 언어로 적기.

- 2026-12-22 task: T-038
- 2026-12-22 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-22 작은 기능: 리더 안내문의 이름과 그것을 읽는 곳만 바뀌고 새 API·표·라이브러리·되돌리기 어려운 결정 없음
- 2026-12-22 review: plan 1 reviewers, 6 findings (6 fixed)
- 2026-12-22 decision: 이름은 en autonomous work, zh 自主工作이고 by·반각 괄호·approved:·Status 꼴은 그대로 — 보고서와 PR 본문이 이미 쓰는 말이고 읽는 코드가 영어 꼴을 읽음, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 읽을 때는 세 이름과 대소문자·전각 괄호·전각 쌍점·긴 줄표를 받되 decision:으로 시작해 표시로 끝나는 줄만 — 결정이 보고서에서 소리 없이 빠지지 않고 표시를 인용한 사람의 결정은 섞이지 않음, 의견 셋과 검토자 일치 (by 자율 작업)
- 2026-12-22 decision: 이미 적힌 한국어 표시는 고치지 않고 계속 읽음 — 기록은 그때의 사실, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 approved: intent and acceptance (3 items) by 자율 작업
- 2026-12-22 red: 5e96024 — 세 항목 모두 실패(en 안내문에 한국어 이름, en·zh 결정을 읽지 못함, 표시가 떼어지지 않음)
- 2026-12-22 fix: 글 표에 `runner.author`(세 언어), leaderPrompt가 그 이름을 쓰고 taskFacts가 세 이름을 줄 끝에서 읽음. 기존 테스트는 단언을 그대로 두고 review-unify-rest의 실행에 `lang: "ko"`만 넣음, no-stray-korean의 `by 자율 작업` 예외를 뺌
- 2026-12-22 확인: 저장소의 progress.md 전체에서 옛 정규식과 새 정규식이 읽은 결정 186개가 같음(다른 것 0개)
- 2026-12-22 verify: 918826a에서 `scripts/verify` → VERIFIED (4 checks, 180 acceptance items, red 3개 통과, tests 751 -> 754, 증거 .pmaster/evidence/auto-author-marker/20261222-061257-562-43d3) (human interventions: 0, none)
- 2026-12-22 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-22 확인 못 함: en·zh 설정으로 실제 자율 작업을 돌려 리더가 그 언어의 표시를 그대로 적는지(안내문과 읽는 함수만 테스트로 확인)
- 2026-12-22 self-correct: nothing due
