# one-answer-rule 진행 기록

T-160: 검토 답을 세는 규칙 하나로.

- 2026-12-26 task: T-160
- 2026-12-26 reviewers: 1 (by 자율 작업, 시작 화면에서 승인)
- 2026-12-26 size: 작지 않음 — 고치는 코드는 파일 하나지만 머지 관문이 세는 검토자를 정함 (by 자율 작업)
- 2026-12-26 읽은 문서: TASKS.md T-160, product/PRODUCT.md, product/features/review-answer-kept/, docs/wiki/architecture/autonomous-{review,runner,judging}.md, docs/wiki/policy/autonomous-merge.md, pmx-run·pmx-plan·pmx-review 스킬
- 2026-12-26 확인: 이 컴퓨터의 자율 작업 검토 기록에서 센 답 109개가 모두 `REVIEW_SCHEMA`에 맞음(모두 Claude). 대화 기록이 남은 검토 세션 130개가 모두 StructuredOutput으로 답하고 그것이 마지막 말임. 외부 모델의 실제 답은 기록에 없음
- 2026-12-26 decision: Claude 검토자는 `structured_output`만 세고 글의 JSON은 세지 않음 — 의견 셋 일치, 글은 예나 초안일 수 있음 (by 자율 작업)
- 2026-12-26 decision: 정상으로 끝난 세션에는 "마지막 말" 조건을 더하지 않음 — 의견 셋 일치, Claude Code가 정상이라고 한 답임 (by 자율 작업)
- 2026-12-26 decision: 외부 모델의 형식이 틀리면 채워 주지 않고 세지 않음, 지시문에 틀리기 쉬운 것을 적음 — 의견 셋 일치 (by 자율 작업)
- 2026-12-26 decision: 형식이 틀린 답의 치명적 지적은 열린 지적으로 남김 — 의견은 2대 1로 버리자는 쪽이었으나, 지금 머지를 막는 지적이 사라지면 관문이 느슨해짐 (by 자율 작업)
- 2026-12-26 review: plan 1 reviewers, 8 findings (6 fixed)
- 2026-12-26 approved: intent and acceptance (4 items) by 자율 작업
- 2026-12-26 red: `test: one-answer-rule acceptance criteria` — 새 테스트 7개가 고치기 전 코드에서 모두 실패, 전부터 있던 11개는 통과
- 2026-12-26 fix: 답을 세는 규칙을 `judgeAnswer` 하나로 모음. `main.mjs`는 `task.findings`가 세지 않은 답의 남은 지적도 담게 한 줄만 바꿈
- 2026-12-26 verify: 완료 기준 4개 통과. 자율 작업과 검토의 테스트 파일 26개를 함께 돌려 하나(`main-ci-by-name`) 말고 모두 통과. 그 하나는 컴퓨터가 바쁠 때(부하 17, 코어 11) 기다리는 시간을 넘긴 것으로 보이고(T-093에서도 같았음) 따로 돌리면 통과. `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 PR의 CI가 돌림 (human interventions: 0, none)
- 2026-12-26 확인 못 함: 실제 외부 모델과 Codex가 형식을 얼마나 지키는지(가짜 서버로만 확인, 실제 답의 기록이 없음)
- 2026-12-26 확인 못 함: 실제 밤샘 실행(가짜 `claude`·`gh`로만 확인)
- 2026-12-26 review: 코드 단계 pmx-review·judge·land는 자율 작업 실행기의 검토자와 머지 관문이 대신함
- 2026-12-26 self-correct: nothing due
- 2026-12-26 note: `criticalsOf`를 `unkeptReviews`(재개 때 봉인에 없는 검토)와 함께 씀. 검토자가 보안이라고 적은 지적은 거기서도 그 표시가 남고 `unkept-…` 번호가 달라짐. 재개는 고정 복사본의 같은 코드로 돌므로 한 실행 안에서는 번호가 같음
- 2026-12-26 확인: `main.mjs`가 걸린 위키 페이지(merge-gate, sessions, start, resume, parallel)를 구현 뒤에 읽음. 고칠 문장 없음. PR 글은 실행기의 검사(`taskPr`)를 통과함
- 2026-12-26 verify: 바뀐 모듈, `TASKS.md`, `CHANGELOG.md`를 읽는 다른 테스트 파일 22개도 모두 통과 (human interventions: 0, none)
- 2026-12-26 note: main(#155, T-122) 위로 rebase함. `CHANGELOG.md`와 `TASKS.md`만 충돌했고 두 쪽의 줄을 모두 남김. 완료 기준은 바뀌지 않음
- 2026-12-26 verify: rebase 뒤 완료 기준 4개와 관련 테스트 파일 22개를 돌려 `main-ci-by-name` 하나 말고 모두 통과. 그 하나는 고치지 않은 main의 사본에서도 같은 부하(50쯤, 코어 11)에서 똑같이 실패하므로 이 변경과 상관없음, 부하가 내려간 뒤에는 통과함. T-169로 남김. `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음 (human interventions: 0, none)
- 2026-12-26 decision: 형식이 틀린 답의 "아직 열림"도 남기고 머지 관문이 봄 — 2회차 검토가 맞음: 버리면 main에서 막히던 머지가 열림. 기획 검토 때 하지 않기로 한 것을 바꿈 (by 자율 작업)
- 2026-12-26 fix: 2회차 검토의 지적 bugs-1-r2-1~7을 고침. "Critical"처럼 적은 것도 치명적 지적으로 남김, 관점·파일·줄을 남김, 최종 점검의 보고서에 개수와 제목이 나옴, 틀린 칸을 기록에 적음, 대신한 Claude가 시작하지 못한 경우의 테스트, 지시문에 선택 칸의 이름을 적음
- 2026-12-26 decision: bugs-1-r2-8의 외부 모델 기록을 따로 만들기는 하지 않음 — 실행기가 `ok`가 아닌 기록마다 자리를 다시 검토하고 최종 점검에서 답의 수를 세므로 더 넓게 고쳐야 함. "막을 수만 있다"는 규칙은 `blocksOf`와 관문에 넣음. Codex의 `--output-schema`는 T-170으로 남김 (by 자율 작업)
- 2026-12-26 verify: 고친 뒤 완료 기준 4개와 관련 테스트 파일 29개 통과. `main-ci-by-name`(T-169)은 바쁠 때 한 번 실패했고 한가해진 뒤 그 파일 전체(26개)가 통과. `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음 (human interventions: 0, none)
- 2026-12-26 note: main(#157) 위로 rebase함. 충돌 없음, 완료 기준은 바뀌지 않음
- 2026-12-26 fix: 3회차 검토의 치명적 지적 bugs-1-r3-1을 고침. 기록마다 처음 자리의 번호(`seat`)를 적고, 머지 관문과 보고서가 같은 함수(`gate.mjs`의 `reviewersOn`)로 자리를 셈. 새 테스트 2개(대신한 Claude, 실행기로 같은 커밋 두 회차)는 고치기 전 실패함: 실행기는 답하지 않은 자리가 있는데도 머지했음
- 2026-12-26 fix: bugs-1-r3-2~6, 8. 진행 줄이 세지 않은 답의 치명적 지적도 셈, 관문의 세지 않은 답 조건 둘과 `Still-open` 표기의 테스트를 더함, CHANGELOG의 두 문장을 사실에 맞춤, T-170에 형식 문제를 적고 T-173을 더함
- 2026-12-26 decision: 구독 중인 Codex가 아닌 외부 모델이 자리를 잃은 이유는 보고서에 더하지 않고 CHANGELOG에 어디에 있는지 적음 — 지적이 준 두 길 가운데 작은 쪽 (by 자율 작업)
- 2026-12-26 decision: bugs-1-r3-7은 이름만 고치고 `holds` 칸은 나누지 않음 — 지적을 읽는 곳(관문, 재개, 공개 글, 리더의 글, 최종 점검)이 모두 두 칸을 읽어야 하고, 한 곳이 빠지면 치명적 지적을 놓침 (by 자율 작업)
- 2026-12-26 verify: 완료 기준 4개와 관련 테스트 파일 33개 통과. `main-ci-by-name`(T-169)은 바쁠 때 한 번 실패했고, 한가해진 뒤 그 파일 전체(26개)가 통과. `npm run check:docs`, `npm run check:config` 통과. `scripts/verify`와 전체 테스트는 돌리지 않음 (human interventions: 0, none)
