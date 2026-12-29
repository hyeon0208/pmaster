# verify-needs-base 진행 기록

T-082: 견줄 기준을 찾지 못한 검사가 통과로 나오지 않게 함.

- 2026-12-29 task: T-082
- 2026-12-29 reviewers: default (by 자율 작업, 말로 승인)
- 2026-12-29 size: 작지 않음 — verify, git hook, 자율 작업 실행기, 곧 무엇을 막는 코드를 바꿈 (by 자율 작업)
- 2026-12-29 읽은 문서: TASKS.md T-082·T-051·T-117, product/PRODUCT.md, docs/wiki/architecture/autonomous-judging.md, docs/wiki/architecture/autonomous-handover.md, product/features/local-review-real, pmx-run·pmx-plan·pmx-review·pmx-tdd·verify 스킬
- 2026-12-29 인터뷰 생략: 무엇을 지킬지와 정할 것이 T-082에 적혀 있음
- 2026-12-29 review: plan 2 reviewers, 13 findings (10 fixed)
- 2026-12-29 decision: 기준을 찾지 못한 verify는 검사를 모두 돌리고 INCONCLUSIVE로 끝냄 — 의견 셋 일치. 고칠 것이 숨지 않음 (by 자율 작업)
- 2026-12-29 decision: 저장소에 커밋이 하나도 없을 때만 새 프로젝트로 봄 — 의견 셋 일치, 범위는 검토자가 좁힘 (by 자율 작업)
- 2026-12-29 decision: `scripts/prove-check`도 함께 고침 — 의견 셋 일치. 거짓 "증명됨"도 같은 문제 (by 자율 작업)
- 2026-12-29 decision: 실행기는 모든 작업의 커밋을 push 전에 비밀 값 검사하고, `gitleaks`가 없으면 시작하지 않음 — 의견 셋 일치. 올라간 비밀 값은 되돌릴 수 없음 (by 자율 작업)
- 2026-12-29 decision: 그 검사는 언제나 main의 규칙을 씀 — 의견 셋과 검토자 일치, 처음 추천(그 커밋의 규칙)을 바꿈. 오탐을 새로 적은 작업은 보류되어 사람이 처리함 (by 자율 작업)
- 2026-12-29 decision: 한 작업으로 하고 커밋을 셋으로 나눔 — 의견 셋 일치 (by 자율 작업)
- 2026-12-29 approved: acceptance (bug, 4 items) by 자율 작업
- 2026-12-29 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-29 red: 테스트 12개(항목 4개) 모두 실패 확인. verify는 VERIFIED, prove-check는 PROVEN이라 하고, 강제 push가 지나가고, 리더가 커밋한 비밀 값이 머지됨
- 2026-12-29 fix: `whyNoBase`(verify, prove-check), pre-push의 두 변수, 실행기의 `notToPush`를 모든 작업으로 넓힘. 가짜 프로젝트의 테스트 18개 파일에 빈 `check-secrets`를 더함(실행기가 이제 언제나 부름)
- 2026-12-29 decision: 검사 도구가 고장 났을 때 이어받지 않은 작업도 보류함. 있던 테스트의 기대값(T-2 머지)을 바꿈 — 검사하지 못한 커밋은 올리지 않는다는 결정에서 나옴 (by 자율 작업)
- 2026-12-29 self-correct: nothing due
- 2026-12-29 확인 못 함: 실제 GitHub와 실제 밤샘 실행. 가짜 `gh`·`claude`와 이 컴퓨터의 저장소로만 확인함
- 2026-12-29 checked: 완료 기준 4개, verify·Stop hook·기준 찾기 테스트 225개, 실행기 테스트 약 700개, check:docs, check:config 통과. `scripts/verify`는 자율 작업 규칙대로 돌리지 않음(CI가 돌림)
- 2026-12-30 fix: 1회차 검토의 지적 5개를 모두 고침. 실행기의 비밀 값 검사는 커밋이 스스로 적은 예외를 듣지 않음(이어받은 브랜치도), 기준이 없는 저장소에서 Stop hook은 `--base`로 돌린 통과를 쓰지 않음, 안내에 Stop hook과 `scripts/land`에 필요한 것을 더함, 리더의 첫 지시에 검사 규칙을 더함, 규칙 파일마다 테스트를 나눔. 고치기 전에 새 테스트 6개가 실패하는 것을 봄
- 2026-12-30 decision: 사람의 commit·push hook과 CI는 `gitleaks:allow` 주석을 전처럼 들음 — 사람이 쓰는 방법을 바꾸는 일이고 맡은 일이 아님 (by 자율 작업)
- 2026-12-30 checked: 완료 기준 4개, 바뀐 코드의 테스트 307개, check:docs, check:config 통과
