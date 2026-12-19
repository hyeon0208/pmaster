## Review (plan) 2026-12-19 22:11 start-binding

Reviewers: 1 (size small, range 1 from the autonomous run's start screen)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, fresh, goal, structure, security, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 1 기존 테스트 start-question과 충돌 (bugs-1) | accepted | 보내는 질문만 prepare 출력으로, 단언은 그대로. intent "무엇"에 적음 |
| 2 depends·dependsWhy가 숨은 글자 목록에 없음 | accepted | 작업 줄에 출력되는 값. intent 표와 why-shown에 더함 |
| 3 준비 줄에 숨은 줄바꿈 | accepted | hook도 같은 문자를 줄바꿈으로 셈. mismatch-told에 더함 |
| 4 질문 수를 세는 기준 | accepted | tool_input.questions와 answers를 함께 봄. 안내는 다른 줄 안내를 같이 씀(더 있는 줄로 나옴) |
| 5 안내가 사람에게 바로 가지 않음 | accepted | 시작을 골랐는데 시작되지 않은 모든 경우에 systemMessage도 냄 |
| 6 번호 없는 작업의 t1 | rejected | 화면의 순서 번호와 t1의 숫자가 같고 리더는 제목과 이유를 받음 |
| 7 토픽 문서 | accepted | intent "무엇"에 적음 |
| fresh: PreToolUse에서 먼저 막기 | next task | .claude/settings.json은 자율 작업이 고칠 수 없음. TASKS.md T-039 |

