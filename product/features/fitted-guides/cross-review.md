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

