## Review (plan) 2026-12-23 23:42 shared-git-state

Reviewers: 1 (size normal, range 1 from the autonomous run's start screen)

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
| 사람의 홈에 둔 것도 검토 글에 영향을 줌 (bugs-1) | 고침 | 판정용 저장소와 폴더의 자기 설정이 그것보다 먼저 쓰이게 하고 `judged-real`에 단계를 더함. 홈의 다른 git 설정은 T-093에 적음 |
| 검사가 판정용 저장소를 바꿀 수 있음 (bugs-1) | 고침 | 검사가 끝난 뒤 새로 만들고 `others-at-work`에 단계를 더함 |
| 커밋한 것으로 크기도 줄어듦 (bugs-1) | 고침 | `judged-real`에 인원을 더함 |
| 일부만 받은 저장소에서도 만들지 못함 (bugs-1) | 고침 | `check`가 실제로 한 번 만들어 봄 |
| 폴더에 origin/main, 태그, origin 주소가 없음 (bugs-1) | 고침 | 폴더에 넣고 `folder-needs`에 단계를 더함 |
| 최종 점검이 빠짐 (bugs-1) | 고침 | 무엇 1번과 `judged-real`에 더함 |
| fetch 실패를 보지 않음 (bugs-1) | 고침 | 무엇 4번과 `others-at-work`에 더함 |
| 보는 파일이 몇 개인지 기준에 없음 (bugs-1) | 고침 | "새로 보는 파일 둘"로 적음. 이름은 이유 글과 테스트에 있음 |
| 만든 시간과 크기, 디스크 부족 (bugs-1) | 고침 | 걸린 시간을 로그에 남기고, 실패하면 git이 말한 까닭을 그대로 적음. 크기는 재는 데 드는 시간이 아까워 뺌 |
| 공개 범위 (bugs-1, 사람이 정할 것) | 일반적인 말로만 적음 | `decide` 의견 셋 일치 |
| 검사 스크립트 둘을 따로 낼지 (bugs-1, 사람이 정할 것) | 같은 PR, 커밋은 따로 | `decide` 의견 셋 일치(검토자의 추천과 다름): 따로 먼저 내면 큰 지적이 열린 채 알려짐 |

