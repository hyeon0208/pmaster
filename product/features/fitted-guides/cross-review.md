## Review (plan) 2026-12-22 21:23 fitted-guides

Reviewers: 2 (size small, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, goal, security | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, structure, tests | chief architect | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 기획 잠금 때문에 쓸 수 없음 (1, 2) | accepted | plan-gate.mjs:16 확인. 쓰기를 미루는 대신 잠금 안에서 쓸 수 있는 product/experts/로 위치를 옮김 |
| 업데이트 소유권, fit-kept가 미리 통과함 (1, 2) | accepted | 새 위치는 owned()가 false. 항목을 없애고 업데이트 확인을 fit-read에 합침 |
| "정책이 바뀌었을 때"의 기준 없음 (1, 2) | accepted | 0단계에서 정책 변경이 승인됐을 때로 좁힘 |
| 문구 검사의 한계 (1, 2) | accepted | 한계를 적고, 예시 프로젝트에서 한 번 실행함 |
| 영어·빈 파일·경계값 검사 (1, 2) | accepted | fit-short에 넣음 |
| 쓰지 않을 내용 (1) | accepted | 스킬과 fit-skill에 넣음 |
| fe-feat의 보안 조건 (1) | accepted | fit-read에 넣음 |
| 문서 표 (1) | accepted | 무엇 4에 넣음 |
| 작업 전 실패 확인 (2) | accepted | 기준 커밋에서 네 항목이 모두 실패하는지 봄 |
| 위치는 되돌리기 어려움 (2) | accepted | 되돌리기 어려운 결정으로 옮겨 사람에게 물음 |
| 맞춤 파일 보호 (1) | accepted | 보호하지 않고 한계를 적음(추천대로) |
| 거절한 뒤 다시 묻기 (1) | accepted | 다시 묻지 않음(추천대로) |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 한 파일에 전문가별 한 줄, 스킬 없이 | keep | 단계마다 남의 줄까지 읽게 되어 사용자의 "컨텍스트 오염" 우려와 어긋난다. 스킬은 사람이 직접 부를 수 있어야 해서 둔다 |
| PRODUCT.md에 "가장 아픈 실패" 항목만 두기 | keep | 사용자가 전문가마다 맞추기를 원했다 |

## Review (code) 2026-12-22 21:51 fitted-guides

Reviewers: 5 (size large, range 1-5 from progress.md)

### Lineup

| Seat | Perspectives | Persona | By | Note |
|---|---|---|---|---|
| bugs-1 | bugs, tests | senior developer (backend or frontend, by the files changed) | Claude sub-agent |  |
| fresh-2 | fresh, screen | chief architect | Claude sub-agent |  |
| goal-3 | goal | senior product manager (PM) | Claude sub-agent |  |
| structure-4 | structure | tech lead (project rules and reference code) | Claude sub-agent |  |
| security-5 | security | security engineer (thinks like an attacker and tries the attack) | Claude sub-agent |  |

### Opinions

No outside model answered here; the Claude sub-agents report to the leader.

### Leader decision

<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->

| Point (seat) | Decision | Reason |
|---|---|---|
| 언어 검사가 고유명사는 막고 한 글자만 섞은 다른 언어는 통과 (bugs, fresh, goal, security) | accepted | 글자 비율로 판단. 고유명사, 기술 용어, 러시아어, 한 글자 섞은 글을 테스트에 넣음 |
| 실제 실행 기록 없음 (bugs, fresh, goal, structure) | accepted | 리뷰와 동시에 실행했다. 처음 제안, 일부 승인, 정책 변경을 progress.md에 적음 |
| 덧붙일 것이 없거나 나중에 정하면 매번 다시 물음 (bugs, fresh, goal, structure) | accepted | README.md에 "Nothing yet"으로 적고 정책 변경 때만 다시 제안 |
| 새 위험이 생겨도 새 전문가를 제안하지 못함 (goal) | accepted | 새로 필요해진 전문가도 제안. intent 문구도 고쳤고 사람에게 알림 |
| 고칠 때 전후와 이유가 안 보임 (fresh) | accepted | 스킬에 적음 |
| 맞춤 파일이 규칙을 뒤집지 못한다는 말이 없음 (security) | accepted | 13곳에 되풀이하지 않고 AGENTS.md 한 곳에 적음 |
| 보이지 않는 글자, HTML 주석 (security) | accepted | check:docs가 막음 |
| 대문자 확장자, 링크, 폴더 (bugs, security) | accepted | README.md와 점 파일 외에는 모두 이름과 종류를 봄 |
| 자율 작업의 "스스로 정하라"와 충돌 (security) | accepted | leaderPrompt와 pmx-plan 0단계에 적음. 병합 전 검사에서 막는 것은 하지 않음(글로만 정해짐, intent의 한계) |
| docsLanguage 중복, 깨진 설정에서 멈춤 (bugs, structure) | accepted | docs-index.mjs의 함수를 씀 |
| 전문가 목록을 또 적음 (fresh, structure) | accepted | docs/experts/에서 읽음 |
| 표와 제목의 빈틈, 연도를 순서로 오인 (bugs, goal) | accepted | 정규식을 고치고 테스트함 |
| check-skills의 내장 목록 누락 (structure) | accepted | pmx-fit만 넣음. 전부터 빠진 셋은 이 작업 밖 |
| 뜻이 뒤집혀도 통과하는 테스트, 스킬 교체 미확인 (bugs) | accepted | 부정어까지 확인하고, 업데이트 뒤 스킬 내용을 확인 |
| 다시 보기: 기술 이름이 많은 한국어 문장이 막힘 (bugs, fresh, goal, structure) | accepted | 영어 단어를 한 글자로 셈. 지적된 문장을 테스트에 넣음 |
| 다시 보기: 변형 선택자, product/experts 자체가 링크 (security) | accepted | 둘 다 막음(이모지에 쓰는 U+FE00-FE0F는 둠) |
| 다시 보기: 이어 붙인 이모지가 막힘 (bugs, fresh, security, structure) | rejected | 드물고 안전한 쪽의 오탐이다 |
| 불릿과 여러 문장도 통과, 600자는 긺 (fresh) | rejected | 승인된 기준이 600자다. 문장 수는 사람이 승인할 때 본다. 검사를 더 조이지 않음 |

### Fresh start decision

<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->

| Alternative | Choice | Reason |
|---|---|---|
| 공통 가이드 7개 끝에 한 줄씩 넣고 13곳의 연결을 없애기 | keep | 승인된 기준(fit-read)이 스킬 7개와 폴더 6개이고 공통 가이드 내용은 범위 밖이다. 기존 프로젝트도 스킬 쪽 연결은 업데이트로 받는다 |

