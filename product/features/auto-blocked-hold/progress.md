# auto-blocked-hold 진행 기록

T-047: 리더가 막혔다고 끝낸 작업은 바로 보류하기.

- 2026-12-22 task: T-047
- 2026-12-22 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-22 작은 기능: 실행기와 Stop hook의 판정 하나, 새 API·표·라이브러리 없음 (버그 순서로 진행)
- 2026-12-22 decision: 이 기능은 T-047만 다룸. 로컬 브랜치 초안의 기준 브랜치 항목 셋은 빼고 T-037에서 함 — 이 실행에 따로 있는 작업 (by 자율 작업)
- 2026-12-22 decision: 막히면 커밋이 있어도 push 없이 보류, PR은 초안으로 — 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: DONE과 BLOCKED는 나중 줄이 이김, 그 회차에 정상으로 끝난 답만 봄 — 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 재시도 제외는 `noRetry` 표시로, 4시간 초과도 같은 표시로 — 사람의 말 그대로, 의견 셋 일치 (by 자율 작업)
- 2026-12-22 decision: 보류 이유는 고정 글, 리더의 말은 보고서의 리더 줄에만. 연속 보류 비교는 리더의 말로. 공개 저장소에서 보안 내용을 받은 작업이면 리더의 말을 이슈에서 뺌 — 기술 의견의 안, 위험 의견의 공개 유출 지적을 함께 풂 (by 자율 작업)
- 2026-12-22 decision: 리더 세션의 Stop hook은 막힘으로 끝난 답을 허락함 — 의견 셋 일치. 공식 문서의 Stop 입력에 `last_assistant_message`가 있음을 확인 (by 자율 작업)
- 2026-12-22 decision: 커밋 안 한 변경이 있는 작업 폴더를 남기지 않고, 리더에게 막혔다고 하기 전에 커밋하라고 알림 — 사용자 의견의 안, 위험 의견(폴더 남기기)보다 작고 다른 보류와 같음 (by 자율 작업)
- 2026-12-22 review: plan 1 reviewers, 9 findings (7 fixed)
- 2026-12-22 decision: 이유가 제각각인 막힘이 이어져도 실행은 계속함 — 의견 셋 일치, 기획 검토자의 "5번이면 정지"는 남은 작업과 최종 점검을 빠뜨릴 수 있음 (by 자율 작업)
- 2026-12-22 approved: acceptance (bug, 8 items) by 자율 작업
- 2026-12-22 red: 여덟 항목의 테스트 10개가 모두 저마다의 단언에서 실패(검사가 돎, 정지와 겹치면 working, PR 뒤 막힘에도 다음 회차, 첫 막힘 줄을 읽음, 다시 시도함, Stop hook이 막음 등)
- 2026-12-22 fix: `blockedReason` 하나를 실행기와 Stop hook이 같이 씀, `hold`의 `noRetry` 표시로 재시도를 가림(4시간 초과도), 보고서에 브랜치·남은 파일 수, 보안 내용을 받은 작업의 말은 공개 글에서 뺌, 리더 글에 막힘의 뜻
- 2026-12-22 fix: 커밋이 없어 되돌려보내는 글에도 막힘의 뜻을 넣음(blocked-told 테스트에 더함), 주제 문서의 옛 설명 고침
- 2026-12-22 decision: CHANGELOG에 `- WEAKER:` 줄을 넣지 않음 — Stop hook은 그 리더를 놓아줄 뿐이고 그 작업은 전보다 엄격하게 늘 보류됨. 규칙의 예외는 AGENTS.md 표와 CHANGELOG에 적음 (by 자율 작업)
- 2026-12-22 self-correct: nothing due
- 2026-12-22 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-22 확인 못 함: 실제 밤샘 실행에서 막힘을 바로 보류하는 것(이번 실행은 시작 때 고정한 옛 실행기가 판정함). 가짜 gh·claude로만 확인
- 2026-12-22 확인 못 함: 실제 Claude Code 리더 세션이 Stop hook에 `last_assistant_message`를 넘기는지(공식 문서로만 확인, 값이 없으면 지금처럼 막음)
- 2026-12-22 확인 못 함: 새 테스트가 Linux CI에서 통과하는지(이 컴퓨터는 macOS)
- 2026-12-22 verify: bf8743d에서 `scripts/verify --all --base origin/main` → VERIFIED (11 checks, 154 acceptance items, red 8개 통과, tests 710 -> 720, 증거 .pmaster/evidence/_run/20261221-173644-647-31c4), `scripts/audit-run . --base origin/main` → PASS (human interventions: 0, none). 그 뒤 이 줄만 더함
