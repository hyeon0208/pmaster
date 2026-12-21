## Review (plan) 2026-12-22 05:04 auto-criteria-guard

Reviewers: 1 (size tiny, range 1 from the autonomous run's start screen)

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
| 첫 머지 판정 뒤 새 파일(`criteriaClosed`)이 빠짐 (bugs-1) | accepted: 무엇 2에 넣고 lock-matches-runner 단계에 추가 | 실행기는 그 뒤 새 파일을 바뀜으로 돌려보냄 |
| 승인본이 실행기 기록이나 main 값이면 `git checkout` 안내가 틀림 (bugs-1) | accepted: 커밋 값이 승인본과 같을 때만 그 명령을 적고, 아니면 다른 항목 id를 적고 승인본을 쓰거나 BLOCKED | 리더가 따를 수 없는 안내를 주지 않음 |
| 쓰려는 파일만 판정 (bugs-1) | accepted: 무엇 1에 적고 lock-matches-runner 단계에 다른 파일이 바뀐 경우 추가 | 상관없는 쓰기를 막지 않게 |
| git 실패 때 stderr 경고, git은 acceptance.json 경로에서만 (bugs-1) | 뒤만 accepted. 경고는 rejected | hook이 0으로 끝날 때 stderr는 모델에도 사람에게도 보이지 않고 읽는 곳이 없음 |
| 검토자 세션의 환경 변수 (bugs-1) | accepted: lock-where 단계에 `PMX_AUTO_ROLE=reviewer` | 테스트가 무엇을 쓰는지 분명하게 |
| 일치 방법: 임시 git 객체로 실행기 함수 그대로 부르기 (bugs-1 fresh) | rejected → decide Q7 (a): `criteriaFacts`를 새 모듈로 옮기고 "쓰기 결과를 한 커밋 더한 것처럼" 읽게 해 실행기와 guard가 같은 함수를 부름 | 의견 셋 일치. guard가 main.mjs(키·GitHub 모듈)를 읽거나 서로 읽는 구조, hook의 `.git/objects` 쓰기를 피하면서 같은 함수 |
| guard가 run.json 승인본을 믿음 (bugs-1 security) | decide Q8 (a): 믿음, 남는 우회와 재개 때 영향은 알려진 한계·TASKS.md | 의견 셋 일치. guard가 이미 그 폴더 쓰기를 막음. 재개 때 영향은 이번 변경 전부터 있음 |

